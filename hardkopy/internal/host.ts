/* The in-process loader for a consumer-project's own modules — Vite in middleware
   mode.
   - build and dev use the same one, which is why a page renders identically in
     both; dev additionally uses its middlewares, HMR client and watcher
   - it loads Hardkopy's prerender module too, so that module and the
     consumer-project's components share one copy of React, and one copy of the
     Hardkopy modules that hold state

   `ssrLoadModule` is Vite's name for the mechanism, not a claim about the
   output — the artifact needs no server. */
import { fileURLToPath } from 'node:url';
import { createServer, normalizePath, type LogLevel, type Plugin, type ViteDevServer } from 'vite';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';
import { packEntryPlugin } from '#hardkopy/internal/entries.ts';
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
): Promise<ViteDevServer> {
  return createServer({
    root,
    // The site's prefix (internal/address.ts) is what Vite calls its base. dev
    // then serves every module and public/ file under it. The bundle gets the
    // same one (internal/bundle.ts), so import.meta.env.BASE_URL has one value
    // everywhere.
    base: `${prefix}/`,
    appType: 'custom',
    // In middleware mode Vite opens a port of its own for hot reload, and
    // without a host it listens on every network interface. The dev server is
    // a local developer tool and not a public host, so that port is held to
    // loopback as dev-server.ts holds its own. Vite gives the same host to the
    // browser client as the address to connect to.
    server: { middlewareMode: true, hmr: { host: '127.0.0.1' } },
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
    plugins: [packEntryPlugin(root), ...plugins],
  });
}

/** Load a site's sitemap module and check its default export is one. The cast
    is unchecked — this guard is the diagnostic tsc can no longer give across
    the host, so it names what the module must export. */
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
  return sitemap;
}

export async function loadPrerender(host: ViteDevServer): Promise<PrerenderModule> {
  // Resolved as an import, so it finds the .tsx file when the tests run the
  // source, and the compiled .js file when a consumer-project runs the package.
  const file = fileURLToPath(import.meta.resolve('#hardkopy/internal/prerender.tsx'));
  return (await host.ssrLoadModule(normalizePath(file))) as PrerenderModule;
}
