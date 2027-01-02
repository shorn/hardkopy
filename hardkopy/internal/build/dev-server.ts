/* The dev server — what a framework hides behind `astro dev`, written out.

   A page request runs the same prerender the static build runs, then goes
   through transformIndexHtml so Vite can inject its HMR client and the
   React-refresh preamble. Island edits hot-reload in place; any other src edit
   pushes a full reload. Errors render Vite's overlay and clear themselves on
   the next good reload. A page is checked as the build checks it (internal/check/check.ts),
   but for what takes the other pages or the compiled files.

   What is at an address comes from the model of the site (internal/site/site-model.ts), as
   in a build, so a redirect or a feed is answered with the very text that the
   build writes. An address that isn't in it serves the declared notFound page at
   404 (the route-listing diagnostic without it, and a terminal line either way).
   The model is made again for each page and isn't kept, because nothing says
   reliably when it's out of date: Vite's watcher reports an edit some time after
   it's made, and never sees one outside the root, which a link in public/ can lead
   to. On a site with a prefix (internal/site/address.ts), only URLs under the prefix are
   answered, as on the published site.

   Deliberately not a polished framework dev experience — enough to author
   against, and small enough to read. */
import http from 'node:http';
import { existsSync, watch } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { isAbsolute, relative, resolve } from 'node:path';
import type { Root } from 'hast';
import { normalizePath, type ViteDevServer } from 'vite';
import {
  outsideSiteHtml,
  prefixOf,
  readAddress,
  withoutPrefix,
} from '#hardkopy/internal/site/address.ts';
import { browserExports, browserFilesOf, fileOf } from '#hardkopy/internal/browser/browser-export.ts';
import { linesFor, runChecks } from '#hardkopy/internal/check/check.ts';
import { refuseUnknownKinds } from '#hardkopy/internal/check/check-file-kind.ts';
import { contentTypeOf } from '#hardkopy/internal/source/content-type.ts';
import { escapeMarkup } from '#hardkopy/internal/site/document.ts';
import { callerIn, createHost, givePagesAddresses, loadPrerender, loadSitemap } from '#hardkopy/internal/build/host.ts';
import type { Site, SiteNotFoundPage, SitePage } from '#hardkopy/internal/site/site-model.ts';
import { nearestRoute } from '#hardkopy/internal/site/nearest.ts';
import { elementsOf, pageText } from '#hardkopy/internal/page/page-tree.ts';
import { ImportedFiles } from '#hardkopy/internal/source/imported-file.ts';
import { PageAddresses } from '#hardkopy/internal/site/page-address.ts';
import { hardkopyPlugins } from '#hardkopy/internal/build/plugin.ts';
import { assetDirOf, generateSidecars, isSidecarSource } from '#hardkopy/internal/source/sidecar.ts';
import { makeSite } from '#hardkopy/internal/site/site.ts';
import { makeSourceModel, type SourceModel } from '#hardkopy/internal/source/source-model.ts';
import type { OutputFile } from '#hardkopy/internal/build/write-site.ts';

export interface DevServerOptions {
  root: string;
  /** Root-relative module path of the site's sitemap (no leading slash). */
  sitemap: string;
  port: number;
  /** The same as in the build (BuildOptions), and so is robots. */
  canonicalBase?: string;
  robots?: string;
}

/** The render-failure flag, shared by the two halves that need it: servePage
    sets it, wireLiveReload acts on it and clears it. An explicit carrier
    because the coupling is otherwise invisible from either side. */
interface RenderState {
  broken: boolean;
}

/** What rendering one page needs, minus the request itself. */
interface PageRenderer extends DevServerOptions {
  host: ViteDevServer;
  /** Every file imported in this session. One that has been edited since then has
      a new address, and is still at the old one too. */
  imported: ImportedFiles;
  pageAddresses: PageAddresses;
  /** What the terminal already has about the site's transforms. */
  said: Set<string>;
}

export async function startDevServer(opts: DevServerOptions): Promise<void> {
  const { root, port, canonicalBase } = opts;
  const prefix = prefixOf(canonicalBase);

  watchSidecars(root);
  const imported = new ImportedFiles();
  const pageAddresses = new PageAddresses();
  const host = await createHost(root, prefix, 'info', hardkopyPlugins(root, prefix, imported, pageAddresses));
  const render: RenderState = { broken: false };
  wireLiveReload(host, root, render);

  const page: PageRenderer = { ...opts, host, imported, pageAddresses, said: new Set() };
  const server = http.createServer((req, res) => {
    const requested = req.url ?? '/';
    const url = withoutPrefix(requested, prefix);
    // Checked before Vite sees the request: in middleware mode Vite also
    // answers a URL that lacks its base (vite 8.0.16), and a wrong URL would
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
    // (Vite's HMR websocket port is not covered: doc/todo.md.)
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
   wireLiveReload pushes re-transforms it. */
function watchSidecars(root: string): void {
  const regenerate = (): void => {
    generateSidecars(root)
      .then((changed) => { for (const f of changed) console.log(`content types regenerated: ${f}`); })
      .catch((err: unknown) => console.error('type generation failed:', err));
  };
  watch(resolve(root, 'src'), { recursive: true }, (_event, file) => {
    if (file !== null && isSidecarSource(file)) regenerate();
  });
  if (existsSync(assetDirOf(root))) {
    watch(assetDirOf(root), { recursive: true }, (_event, file) => {
      if (file !== null && isSidecarSource(file)) regenerate();
    });
  }
  // Every file in there can be imported.
  if (existsSync(resolve(root, 'public'))) watch(resolve(root, 'public'), { recursive: true }, regenerate);
}

/* Live reload. transformIndexHtml already puts Vite's WebSocket client in every
   page; this is the sending half a framework would provide. Page/content modules
   live only in the sitemap's module graph, and Vite never notifies the browser
   about that graph — so push a full-reload ourselves. Files in the CLIENT graph
   are skipped: they are Vite's own HMR business — React refresh hot-swaps
   React islands in place, and other frameworks' island files (excluded from
   plugin-react in vite.config.ts) dead-end into Vite's own full reload.
   (Generated sidecars land outside the filter.)
   A file in public/ counts too, because a page can be refused for what's there or
   isn't. Nothing else does, and that's a decision, not an oversight: reload serves
   site authoring, not framework work — Hardkopy edits (the prerender module
   included) take effect on manual refresh. */
function wireLiveReload(
  host: ViteDevServer,
  root: string,
  render: RenderState,
): void {
  const watched = ['src', 'public'].map((dir) => `${normalizePath(resolve(root, dir))}/`);
  host.watcher.on('all', (_event, file) => {
    const f = normalizePath(file);
    if (!watched.some((dir) => f.startsWith(dir))) return;
    if (render.broken) {
      // A module whose transform FAILED never joined the module graph (vite
      // 8.0.16, verified empirically), so the edit that fixes it invalidates
      // nothing and the cached rejection would be served forever. Reset the
      // whole render graph instead — coarse, but dev renders per-request anyway.
      host.environments.ssr.moduleGraph.invalidateAll();
      render.broken = false;
    }
    if (host.environments.client.moduleGraph.getModulesByFile(f)?.size) return;
    host.environments.client.hot.send({ type: 'full-reload' });
  });
}

/** The elements whose URLs Vite's HTML transform changes. A script is one only
    when it has a src, because Vite has to transform the code inside any other. */
const URL_ELEMENTS: ReadonlySet<string> = new Set([
  'audio', 'embed', 'image', 'img', 'input', 'link', 'meta', 'object', 'source', 'track', 'use', 'video',
]);

/** A rendered page with what Vite adds to it in dev.

    Vite also puts its base in front of every '/'-rooted src and href on the
    page (vite 8.0.16), and on a site with a prefix every one of them has it
    already. vite-ignore is Vite's own way to leave an element alone, and Vite takes
    the attribute off again. The tree is this request's own, so changing it changes
    no other page.

    Vite doesn't get to see the contents of a sealed island (internal/page/page-tree.ts).
    They go back in afterwards, because its framework expects them as they were. */
async function toDevHtml(
  host: ViteDevServer,
  site: Site,
  url: string,
  tree: Root,
): Promise<string> {
  if (site.prefix !== '') {
    for (const { tagName, properties } of elementsOf(tree)) {
      const isScriptFile = tagName === 'script' && properties['src'] !== undefined;
      if (isScriptFile || URL_ELEMENTS.has(tagName)) properties['vite-ignore'] = true;
    }
  }
  const sealed: string[] = [];
  for (const { properties } of elementsOf(tree)) {
    const { dataHardkopySealed: text } = properties;
    if (typeof text !== 'string') continue;
    properties['dataHardkopySealed'] = `<!--sealed island ${sealed.push(text) - 1}-->`;
  }
  const html = await host.transformIndexHtml(url, pageText(tree));
  return html.replace(/<!--sealed island (\d+)-->/g, (_, index) => sealed[Number(index)] ?? '');
}

const sendHtml = (res: http.ServerResponse, status: number, html: string): void => {
  res.statusCode = status;
  res.setHeader('content-type', 'text/html; charset=utf-8');
  res.end(html);
};

/* Anything that making the site or rendering the page throws gets the overlay, and
   never a bare 404, because its message is what the author needs to read.
   `url` is the requested one without the site's prefix. */
async function servePage(
  page: PageRenderer,
  render: RenderState,
  url: string,
  res: http.ServerResponse,
): Promise<void> {
  const address = readAddress(url);
  try {
    // Before the model is made, because a page can have many images, and each would
    // wait for a model of its own.
    const file = address === undefined ? undefined : page.imported.byAddress.get(address);
    if (file !== undefined && existsSync(file)) {
      await sendFile(res, { file, content: { copyOf: file } });
      return;
    }
    const { site, source } = await loadSite(page);
    const item = address === undefined ? undefined : site.byAddress.get(address);
    if (item === undefined) {
      await serveNotFound(page, site, source, address ?? url, res);
    } else if (item.kind === 'page') {
      const tree = await renderPage(page, site, source, item);
      sendHtml(res, 200, await toDevHtml(page.host, site, url, tree));
    } else {
      await sendFile(res, item);
    }
  } catch (err) {
    const e = err instanceof Error ? err : new Error(String(err));
    render.broken = true;
    page.host.ssrFixStacktrace(e);
    console.error(e); // render throws aren't logged by Vite (module-load ones are)
    sendHtml(res, 500, errorOverlayHtml(e, prefixOf(page.canonicalBase)));
  }
}

/** The two models that a build would make, but for what only compiling the scripts finds or
    makes, which dev doesn't have. */
async function loadSite(page: PageRenderer): Promise<{ site: Site; source: SourceModel }> {
  const { host, root, canonicalBase, robots, pageAddresses } = page;
  const sitemap = await loadSitemap(host, page.sitemap);
  const source = await makeSourceModel(host, page.sitemap, sitemap, page.imported);
  refuseUnknownKinds(host, source, 'load-sitemap');
  givePagesAddresses(host, sitemap, source, prefixOf(canonicalBase), pageAddresses);
  const site = await makeSite({ root, sitemap, canonicalBase, robots, imported: importedNow(page), compiled: undefined });
  return { site, source };
}

/** The files that the site imports now. One that it imported earlier in the session
    isn't on the site any more, whether it's still there or not, and then Vite
    has no importer for it.

    Don't look for them by going through the imports, from the sitemap on. Vite
    doesn't know that a module is imported if the sitemap works out its name, as in
    import(new URL(name, import.meta.url).href). */
function importedNow({ host, imported }: PageRenderer): ReadonlyMap<string, string> {
  const { moduleGraph } = host.environments.ssr;
  const isImported = (file: string): boolean => Boolean(moduleGraph.getModuleById(file)?.importers.size);
  return new Map([...imported.byAddress].filter(([, file]) => isImported(file)));
}

async function serveNotFound(
  page: PageRenderer,
  site: Site,
  source: SourceModel,
  address: string,
  res: http.ServerResponse,
): Promise<void> {
  console.log(`[dev] no route ${address}${nearestRoute(address, site.pages)}`);
  // For Vite the page is always at the same address, because Vite stops at one with a
  // broken escape (vite 8.0.16).
  const url = '/404';
  const html =
    site.notFound === undefined
      ? await page.host.transformIndexHtml(url, devNotFoundHtml(address, site))
      : await toDevHtml(page.host, site, url, await renderPage(page, site, source, site.notFound));
  sendHtml(res, 404, html);
}

async function sendFile(res: http.ServerResponse, { file, content }: OutputFile): Promise<void> {
  const body = 'text' in content ? content.text : await readFile(content.copyOf);
  res.statusCode = 200;
  res.setHeader('content-type', contentTypeOf(file));
  res.end(body);
}

/** Where Vite serves a file, which can be outside the root. Dev has nothing to compile,
    because Vite does that for each file that a browser asks for. */
function servedAt(root: string, prefix: string, file: string): string {
  const path = normalizePath(relative(root, file));
  // On Windows it's a full path if the file is on another drive.
  return path.startsWith('..') || isAbsolute(path) ? `${prefix}/@fs/${file.replace(/^\//, '')}` : `${prefix}/${path}`;
}

async function renderPage(
  page: PageRenderer,
  site: Site,
  source: SourceModel,
  wanted: SitePage | SiteNotFoundPage,
): Promise<Root> {
  const { host, pageAddresses } = page;
  const { prerenderPage } = await loadPrerender(host);
  const addressOf = (file: string): string => servedAt(site.root, site.prefix, file);
  const browserFiles = browserFilesOf(browserExports(host, pageAddresses), (module) => ({
    address: addressOf(module),
    // Vite puts the styles that a script imports on the page itself.
    stylesheets: [],
  }));
  const rendered = await prerenderPage(
    {
      site,
      source,
      browserFiles,
      callerIn: (stack) => callerIn(host, stack),
      addressOf: (sheet) => addressOf(fileOf(sheet)),
    },
    wanted,
  );
  const unsaid = rendered.unchanged.filter(({ what }) => !page.said.has(what));
  for (const { what } of unsaid) page.said.add(what);
  for (const line of linesFor(unsaid)) console.log(`[dev]${line}`);
  runChecks(site, [rendered], source);
  return rendered.tree;
}

/* The developer-facing 404 for a site with no declared notFound page: the
   build's refusal voice (nearestRoute's hint), then every declared route as a
   link, declaration order. Served through transformIndexHtml like any page,
   so it joins live reload — declaring the missing page replaces the
   diagnostic by itself. */
const devNotFoundHtml = (address: string, { pages, prefix }: Site): string => {
  const links = pages
    .map((page) => `<li><a href="${escapeMarkup(prefix + page.address)}">${escapeMarkup(page.address)}</a></li>`)
    .join('\n');
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>404 — dev</title></head><body>
<h1>${escapeMarkup(`${address} is not a declared route${nearestRoute(address, pages)}`)}</h1>
<p>Declared routes:</p>
<ul>
${links}
</ul>
</body></html>`;
};

// oxc/Vite error text is written for a terminal: strip the SGR colour codes
// before it goes anywhere near a browser.
const stripAnsi = (s: string): string => s.replace(/\x1b\[[0-9;]*m/g, '');

/* Vite core's own error-middleware pattern (vite 8.0.16, and /@vite/client is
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
