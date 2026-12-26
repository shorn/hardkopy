/* The in-process loader for a consumer-project's own modules — Vite in middleware
   mode.
   - build and dev use the same one, which is why a page renders identically in
     both; dev additionally uses its middlewares, HMR client and watcher
   - it loads Hardkopy's prerender module too, so that module and the
     consumer-project's components share one copy of React, and one copy of the
     Hardkopy modules that hold state

   `ssrLoadModule` is Vite's name for the mechanism, not a claim about the
   output — the artifact needs no server. */
import type { Server } from 'node:http';
import { relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer, normalizePath, type LogLevel, type Plugin, type ViteDevServer } from 'vite';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';
import { buildOnlyCheckPlugin } from '#hardkopy/internal/build-only-check.ts';
import { declaredPacks, packEntryPlugin } from '#hardkopy/internal/entries.ts';
import type { prerenderNotFound, prerenderPage } from '#hardkopy/internal/prerender.tsx';

/** The prerender module's surface, as the host hands it back. */
export interface PrerenderModule {
  prerenderPage: typeof prerenderPage;
  prerenderNotFound: typeof prerenderNotFound;
}

export function createHost(
  root: string,
  prefix: string,
  logLevel: LogLevel = 'info',
  plugins: readonly Plugin[] = [],
  /** The server that a page's hot reload connects to. Absent = no page is ever
      open to reload, as in a build. */
  reloadServer?: Server,
): Promise<ViteDevServer> {
  return createServer({
    root,
    // The site's prefix (internal/address.ts) is what Vite calls its base. dev
    // then serves every module and public/ file under it. The bundle gets the
    // same one (internal/bundle.ts), so import.meta.env.BASE_URL has one value
    // everywhere.
    base: `${prefix}/`,
    appType: 'custom',
    server: { middlewareMode: true, ...(reloadServer === undefined ? { ws: false } : {}) },
    logLevel,
    // always the consumer-project's own React, for the reason given in bundle.ts
    resolve: { dedupe: ['react', 'react-dom'] },
    // Vite leaves an installed package for node to load, and node would give
    // the consumer-project's components a second copy of Hardkopy's modules. Two of
    // those hold what prerender sets for the components to read: the highlighter
    // (build-library/highlight.ts) and the route table (internal/routes.ts).
    ssr: { noExternal: ['hardkopy'] },
    // dev serves the synthesized pack entries from the same plugin the bundle
    // uses, so a page's <script> url means the same thing in both; callers
    // append per-run plugins (the image collection) the same way
    plugins: [
      packEntryPlugin(root),
      buildOnlyCheckPlugin(root),
      ...(reloadServer === undefined ? [] : [hotReloadPlugin(reloadServer)]),
      ...plugins,
    ],
  });
}

/** Makes hot reload share dev's own server. Left alone in middleware mode, Vite
    opens a port for it, 24678, which is the same for every site and is open to
    the whole network (vite 8.4.6). Of two dev servers, only the one that got the
    port would then reload its pages.
    A plugin sees what vite.config.ts says about hot reload, and that still
    counts: a site can turn it off, or say how a browser gets to it through a
    proxy. Only a port is dropped, because nothing listens on another one. */
function hotReloadPlugin(server: Server): Plugin {
  return {
    name: 'hardkopy-hot-reload',
    config(config) {
      const options = (config.server ??= {});
      if (options.hmr === false) options.ws = false;
      if (options.ws === false) return;
      const { port: _port, ...set } = typeof options.hmr === 'object' ? options.hmr : {};
      const settings = { ...set, server: set.server ?? server };
      options.hmr = settings;
      // where a newer Vite keeps all of them but `overlay` (vite 8.4.6)
      if (options.ws !== undefined) options.ws = settings;
    },
  };
}

/** Load a site's sitemap module and check its default export is one, and that
    each pack it names is one that the browser can start. The cast is unchecked —
    this guard is the diagnostic tsc can no longer give across the host, so it
    names what the module must export. */
export async function loadSitemap(
  host: ViteDevServer,
  sitemapPath: string,
): Promise<Sitemap<unknown>> {
  const mod = (await host.ssrLoadModule(`/${sitemapPath}`)) as { default?: Sitemap<unknown> };
  const sitemap = mod.default;
  if (!sitemap || !Array.isArray(sitemap.pages) || typeof sitemap.shell !== 'function') {
    throw new Error(
      `/${sitemapPath} must default-export a Sitemap: { pages, shell } (hardkopy/declaration/sitemap.ts)`,
    );
  }
  await checkPackExports(host, sitemap);
  return sitemap;
}

/** Refuses a pack that isn't its module's default export. The entry that starts
    a pack imports the default one (internal/entries.ts), so the islands of any
    other would never start. And a page loads the styles of everything that the
    module imports, which is right only if the module has nothing else to do. */
async function checkPackExports(host: ViteDevServer, sitemap: Sitemap<unknown>): Promise<void> {
  const graph = host.environments.ssr.moduleGraph;
  for (const pack of declaredPacks(sitemap)) {
    // one that isn't a file is packEntry's to refuse
    if (!/^file:/.test(pack.url)) continue;
    const file = normalizePath(fileURLToPath(pack.url));
    // Loaded by whichever of the two loaded it for the sitemap, or it would be
    // another copy: node loads an installed package, and Vite the site's files.
    const isVites = graph.getModulesByFile(file) !== undefined;
    const mod = (await (isVites ? host.ssrLoadModule(file) : import(pack.url))) as {
      default?: unknown;
    };
    if (mod.default === pack) continue;
    const shown = normalizePath(relative(host.config.root, file));
    throw new Error(
      `a pack in ${shown} is not that file's default export — a pack has a file to itself: export default pack(import.meta, …)`,
    );
  }
}

export async function loadPrerender(host: ViteDevServer): Promise<PrerenderModule> {
  // Resolved as an import, so it finds the .tsx file when the tests run the
  // source, and the compiled .js file when a consumer-project runs the package.
  const file = fileURLToPath(import.meta.resolve('#hardkopy/internal/prerender.tsx'));
  return (await host.ssrLoadModule(normalizePath(file))) as PrerenderModule;
}
