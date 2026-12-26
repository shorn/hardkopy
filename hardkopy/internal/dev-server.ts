/* The dev server — what a framework hides behind `astro dev`, written out.

   A page request runs the same prerender the static build runs, then goes
   through transformIndexHtml so Vite can inject its HMR client and the
   React-refresh preamble. Island edits hot-reload in place; any other src edit
   pushes a full reload. Errors render Vite's overlay and clear themselves on
   the next good reload. An unknown route serves the declared notFound page at
   404 (the route-listing diagnostic without it, and a terminal line either
   way), and a redirect `from` serves the same stub the artifact would —
   parity over a live 302. On a site with a prefix (internal/address.ts), only
   URLs under the prefix are answered, as on the published site.

   Deliberately not a polished framework dev experience — enough to author
   against, and small enough to read. */
import http from 'node:http';
import { existsSync, watch } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { normalizePath, type Plugin, type ViteDevServer } from 'vite';
import {
  decodePath,
  outsideSiteHtml,
  prefixOf,
  withoutPrefix,
} from '#hardkopy/internal/address.ts';
import { packEntry, packEntryUrl } from '#hardkopy/internal/entries.ts';
import { createHost, loadPrerender, loadSitemap } from '#hardkopy/internal/host.ts';
import {
  buildRoutes,
  htmlEscape,
  nearestRoute,
  redirectStubHtml,
  type RouteEntry,
  type RouteTable,
} from '#hardkopy/internal/routes.ts';
import type { PrerenderOptions } from '#hardkopy/internal/prerender.tsx';
import { imageMime } from '#hardkopy/internal/image-kind.ts';
import { imageModulesPlugin, type ImageCollection } from '#hardkopy/internal/image-modules.ts';
import { assetDirOf, generateSidecars, isSidecarSource } from '#hardkopy/internal/sidecar.ts';
import type { HighlightFn } from '#hardkopy/build-library/highlight.ts';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';

export interface DevServerOptions {
  root: string;
  /** Root-relative module path of the site's sitemap (no leading slash). */
  sitemap: string;
  port: number;
  highlight: HighlightFn;
  canonicalBase: string | undefined;
}

/** The render-failure flag, shared by the two halves that need it: servePage
    sets it, liveReloadPlugin acts on it and clears it. An explicit carrier
    because the coupling is otherwise invisible from either side. */
interface RenderState {
  broken: boolean;
}

/** What rendering one page needs, minus the request itself. */
interface PageRenderer {
  host: ViteDevServer;
  root: string;
  sitemapPath: string;
  highlight: HighlightFn;
  images: ImageCollection;
  canonicalBase: string | undefined;
  prefix: string;
}

export async function startDevServer(opts: DevServerOptions): Promise<void> {
  const { root, sitemap: sitemapPath, port, highlight, canonicalBase } = opts;
  const prefix = prefixOf(canonicalBase);

  watchSidecars(root);
  // The session's image collection: pages rendering through the host fill it,
  // and serveImage answers those URLs — the very ones build would emit.
  const images: ImageCollection = new Map();
  const render: RenderState = { broken: false };
  const plugins = [imageModulesPlugin(root, images, prefix), liveReloadPlugin(root, render)];
  // Vite's hot reload is what an upgrade is for. A client that offers HTTP/2, as
  // Java's does, also asks for one, and would wait forever if nobody took it.
  const server = http.createServer({
    shouldUpgradeCallback: (req) => req.headers.upgrade?.toLowerCase() === 'websocket',
  });
  const host = await createHost(root, prefix, 'info', plugins, server);

  const page: PageRenderer = { host, root, sitemapPath, highlight, images, canonicalBase, prefix };
  server.on('request', (req, res) => {
    const requested = req.url ?? '/';
    const url = withoutPrefix(requested, prefix);
    // Checked before Vite sees the request: in middleware mode Vite also
    // answers a URL that lacks its base (vite 8.4.6), and a wrong URL would
    // then work here and nowhere else.
    if (url === undefined) {
      console.log(`[dev] ${requested} is outside the site, which is at ${prefix}/`);
      sendHtml(res, 404, outsideSiteHtml(prefix));
      return;
    }
    // Vite handles assets, @vite/client and /src/* first; the page render is
    // the fallthrough.
    host.middlewares(req, res, () => servePage(page, render, url, res));
  });

  server.on('error', (err) => {
    // The bind is the collision check — no pre-flight probe. Named here
    // because the alternative is an uncaught-'error' stack burying the fact.
    if ((err as NodeJS.ErrnoException).code === 'EADDRINUSE') {
      console.error(
        `[dev] port ${port} is already in use — something else is listening; free it, or pass a different port`,
      );
      process.exit(1);
    }
    throw err;
  });
  // Loopback only. The dev server is a local developer tool and not a public
  // host: nothing in it is hardened, so it must not be reachable from another
  // machine. Without an address node listens on every network interface.
  server.listen(port, '127.0.0.1', () =>
    console.log(`dev server: http://localhost:${port}${prefix}/`),
  );
}

/* Keeps the generated sidecars tracking content edits during the session, so
   tsc/editor errors stay honest while authoring. The kinds come from the
   sidecar table; out/asset-root/ is watched too when it exists (prepare ran before
   dev), so a store re-sync mid-session is picked up. Content itself needs no
   extra plumbing: the .md is in the host's module graph, so the full-reload
   liveReloadPlugin pushes re-transforms it. */
function watchSidecars(root: string): void {
  const regenerate = (file: string | null): void => {
    if (file === null || !isSidecarSource(file)) return;
    generateSidecars(root)
      .then((changed) => { for (const f of changed) console.log(`content types regenerated: ${f}`); })
      .catch((err: unknown) => console.error('type generation failed:', err));
  };
  watch(resolve(root, 'src'), { recursive: true }, (_event, file) => regenerate(file));
  if (existsSync(assetDirOf(root))) {
    watch(assetDirOf(root), { recursive: true }, (_event, file) => regenerate(file));
  }
}

/* Live reload. transformIndexHtml already puts Vite's WebSocket client in every
   page; this is the sending half a framework would provide. Page/content modules
   live only in the sitemap's module graph, and Vite never notifies the browser
   about that graph — so push a full-reload ourselves. Files in the CLIENT graph
   are skipped: they are Vite's own HMR business — React refresh hot-swaps
   React islands in place, and other frameworks' island files (excluded from
   plugin-react in vite.config.ts) dead-end into Vite's own full reload.
   Only the site's own files count: src/, and out/asset-root/, where a picture
   that was missing can appear. That is a decision, not an oversight: reload
   serves site authoring, not framework work. An edit to Hardkopy takes a manual
   refresh if Vite loaded the file, as it does with build-library/, browser/ and
   prerender.tsx, and a restart of dev if node did.
   This is a plugin because Vite answers a change to vite.config.ts by making a
   new server with a watcher of its own, and calls the hook again for it. */
function liveReloadPlugin(root: string, render: RenderState): Plugin {
  const siteDirs = [resolve(root, 'src'), assetDirOf(root)].map(normalizePath);
  return {
    name: 'hardkopy-live-reload',
    configureServer({ watcher, environments: { ssr, client } }) {
      watcher.on('all', (_event, file) => {
        const f = normalizePath(file);
        if (!siteDirs.some((dir) => f.startsWith(`${dir}/`))) return;
        if (render.broken) {
          // The fix can be a file that was missing, such as a picture. Vite
          // doesn't know which module asked for that file (vite 8.4.6), so it
          // invalidates nothing, and the old error would be served forever. Reset
          // the whole render graph instead — coarse, but dev renders per-request
          // anyway.
          ssr.moduleGraph.invalidateAll();
          render.broken = false;
        }
        if (client.moduleGraph.getModulesByFile(f)?.size) return;
        client.hot.send({ type: 'full-reload' });
      });
    },
  };
}

/** The path a request names: percent-decoded, query dropped, and nothing
    else. A page's file name (/about.html) is not a route, so it misses like
    any unknown one, as it does in preview (internal/static-server.ts). */
const pathOf = (url: string): string => decodePath(url.split('?')[0] ?? '/');

/* The elements whose URLs Vite's HTML transform changes, written as React
   writes them. A script without a src is left out, because Vite has to
   transform the code inside it. */
const URL_ELEMENT_RE =
  /<(?:audio|embed|image|img|input|link|meta|object|source|track|use|video|script(?=[^<>]*\ssrc="))(?=[\s/>])/gi;

/** A rendered page with what Vite adds to it in dev.

    Vite also puts its base in front of the '/'-rooted URLs in these elements
    (vite 8.4.6), and on a site with a prefix that is always wrong. A URL that
    Hardkopy wrote would get the prefix twice. A typed URL that lacks the
    prefix would get it here and not in the build, so it would work in dev and
    break when published. vite-ignore is Vite's own way to leave an element
    alone, and Vite takes the attribute off again. */
function toDevHtml(page: PageRenderer, url: string, html: string): Promise<string> {
  const urlsAsWritten =
    page.prefix === '' ? html : html.replace(URL_ELEMENT_RE, '$& vite-ignore');
  // Escaped afresh, because Vite throws on a URL that has a broken escape.
  return page.host.transformIndexHtml(encodeURI(pathOf(url)), urlsAsWritten);
}

const sendHtml = (res: http.ServerResponse, status: number, html: string): void => {
  res.statusCode = status;
  res.setHeader('content-type', 'text/html; charset=utf-8');
  res.end(html);
};

/* Anything the prerender throws is a real error and gets the overlay — the md
   errors are loud and descriptive on purpose, and used to be swallowed into a
   bare 404 here. Building the route table per request keeps its refusals
   (colliding routes, a dangling redirect) on the overlay too.
   `url` is the requested one without the site's prefix. */
async function servePage(
  page: PageRenderer,
  render: RenderState,
  url: string,
  res: http.ServerResponse,
): Promise<void> {
  // An image URL is not a route: the collection knows every image URL the
  // rendered pages carry, and dev streams the source bytes at that same URL —
  // the parity the build's emitted copy has, without a copy.
  if (await serveImage(page.images, url, res)) return;
  try {
    const sitemap = await loadSitemap(page.host, page.sitemapPath);
    const table = buildRoutes(sitemap, page.root, page.prefix);
    const route = pathOf(url);

    const entry = table.entries.find((e) => e.route === route);
    if (entry !== undefined) {
      const html = await renderRoute(page, sitemap, table, entry);
      sendHtml(res, 200, await toDevHtml(page, url, html));
      return;
    }
    const redirectTo = table.redirectFroms.get(route);
    if (redirectTo !== undefined) {
      // the very bytes the artifact would serve
      sendHtml(res, 200, redirectStubHtml(redirectTo, page.canonicalBase));
      return;
    }
    console.log(`[dev] no route ${route}${nearestRoute(route, table.routes)}`);
    const notFound = await renderNotFound(page, sitemap, table);
    if (notFound !== null) {
      sendHtml(res, 404, await toDevHtml(page, url, notFound));
      return;
    }
    sendHtml(res, 404, await toDevHtml(page, url, devNotFoundHtml(route, table)));
  } catch (err) {
    const e = err instanceof Error ? err : new Error(String(err));
    render.broken = true;
    page.host.ssrFixStacktrace(e);
    console.error(e); // render throws aren't logged by Vite (module-load ones are)
    sendHtml(res, 500, errorOverlayHtml(e, page.prefix));
  }
}

/** Streams a collected image, true when the URL was one. A read failure is a
    404, not a crash: the source vanished since the page rendered, and the
    next render re-collects. Stale entries (an old hash after an edit) keep
    serving the current bytes — garbage a reload clears, deliberately not
    chased. */
async function serveImage(
  images: ImageCollection,
  url: string,
  res: http.ServerResponse,
): Promise<boolean> {
  const path = pathOf(url);
  const source = images.get(path)?.source;
  if (source === undefined) return false;
  try {
    const bytes = await readFile(source);
    res.statusCode = 200;
    res.setHeader('content-type', imageMime(source) ?? 'application/octet-stream');
    res.end(bytes);
  } catch {
    res.statusCode = 404;
    res.end(`No image source for ${path}`);
  }
  return true;
}

/* Packs resolve to their source paths: Vite serves and transforms them (and
   the synthesized entries) on demand, so dev needs no bundle step. Styles
   arrive through the modules (Vite injects them on css import), so dev pages
   carry no <link> — a brief unstyled flash is the trade, and it is also why a
   css-only pack loads its own module here where the artifact would load
   nothing. */
const prerenderOptions = (page: PageRenderer, table: RouteTable<unknown>): PrerenderOptions => ({
  highlight: page.highlight,
  resolvePack: (pack) => ({
    script: `${page.prefix}${packEntryUrl(packEntry(page.root, pack))}`,
    stylesheets: [],
  }),
  routes: table,
});

async function renderRoute(
  page: PageRenderer,
  sitemap: Sitemap<unknown>,
  table: RouteTable<unknown>,
  entry: RouteEntry<unknown>,
): Promise<string> {
  const { prerenderPage } = await loadPrerender(page.host);
  return prerenderPage(sitemap, entry, prerenderOptions(page, table)).html;
}

async function renderNotFound(
  page: PageRenderer,
  sitemap: Sitemap<unknown>,
  table: RouteTable<unknown>,
): Promise<string | null> {
  const { prerenderNotFound } = await loadPrerender(page.host);
  return prerenderNotFound(sitemap, prerenderOptions(page, table))?.html ?? null;
}

/* The developer-facing 404 for a site with no declared notFound page: the
   build's refusal voice (nearestRoute's hint), then every declared route as a
   link, declaration order. Served through transformIndexHtml like any page,
   so it joins live reload — declaring the missing page replaces the
   diagnostic by itself. */
const devNotFoundHtml = (route: string, table: RouteTable<unknown>): string => {
  const links = table.entries
    .map(({ route: r }) => `<li><a href="${htmlEscape(table.prefix + r)}">${htmlEscape(r)}</a></li>`)
    .join('\n');
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>404 — dev</title></head><body>
<h1>${htmlEscape(`${route} is not a declared route${nearestRoute(route, table.routes)}`)}</h1>
<p>Declared routes:</p>
<ul>
${links}
</ul>
</body></html>`;
};

// oxc/Vite error text is written for a terminal: strip the SGR colour codes
// before it goes anywhere near a browser.
const stripAnsi = (s: string): string => s.replace(/\x1b\[[0-9;]*m/g, '');

/* Vite core's own error-middleware pattern (vite 8.4.6, and /@vite/client is
   an internal surface with no compatibility promise): a stub page that
   instantiates the red ErrorOverlay, with the error inlined in the HTML — no
   WebSocket race (the client only connects after the page loads, so a pushed
   error message could arrive before anyone listens). Because the stub loads
   /@vite/client it also joins live reload: fix the file and the good page
   replaces the overlay by itself. The `<` escape stops error text from being
   able to close the script tag. */
const errorOverlayHtml = (err: Error, prefix: string): string => {
  const payload = { message: stripAnsi(err.message), stack: stripAnsi(err.stack ?? '') };
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>dev error</title></head><body>
<script type="module">
import { ErrorOverlay } from '${prefix}/@vite/client';
document.body.appendChild(new ErrorOverlay(${JSON.stringify(payload).replace(/</g, '\\u003c')}));
</script>
</body></html>`;
};
