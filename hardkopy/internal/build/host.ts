/* The in-process loader for a consumer-project's own modules — Vite in middleware
   mode.
   - build and dev use the same one, which is why a page renders identically in
     both; dev additionally uses its middlewares, HMR client and watcher
   - it loads Hardkopy's prerender module too, so that module and the
     consumer-project's components share one copy of React

   `ssrLoadModule` is Vite's name for the mechanism, not a claim about the
   output — the artifact needs no server. */
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer, normalizePath, type LogLevel, type Plugin, type ViteDevServer } from 'vite';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';
import type { PageAddresses } from '#hardkopy/internal/site/page-address.ts';
import { declaredNotFound, declaredPages } from '#hardkopy/internal/site/routes.ts';
import { addressesOfPages } from '#hardkopy/internal/site/source-link.ts';
import type { SourceModel } from '#hardkopy/internal/source/source-model.ts';
import { forgetFile, type WrittenAt } from '#hardkopy/internal/page/written.ts';
import type { prerenderPage } from '#hardkopy/internal/page/prerender.tsx';

/** The prerender module's surface, as the host hands it back. */
export interface PrerenderModule {
  prerenderPage: typeof prerenderPage;
}

export function createHost(
  root: string,
  prefix: string,
  logLevel: LogLevel,
  /** Hardkopy's (internal/build/plugin.ts). */
  plugins: readonly Plugin[],
): Promise<ViteDevServer> {
  return createServer({
    root,
    // The site's prefix (internal/site/address.ts) is what Vite calls its base. dev
    // then serves every module and public/ file under it. A build compiles the
    // scripts with the same one (internal/build/compile.ts), so
    // import.meta.env.BASE_URL has one value everywhere.
    base: `${prefix}/`,
    appType: 'custom',
    // In middleware mode Vite opens a port of its own for hot reload, and
    // without a host it listens on every network interface. The dev server is
    // a local developer tool and not a public host, so that port is held to
    // loopback as dev-server.ts holds its own. Vite gives the same host to the
    // browser client as the address to connect to.
    server: { middlewareMode: true, hmr: { host: '127.0.0.1' } },
    logLevel,
    // Vite then compiles each element of TSX with its file and line, in a build too.
    oxc: { jsx: { development: true } },
    // Vite leaves an installed package for node to load, and not one that npm links to.
    // Hardkopy can be either, and with this it's loaded in one way.
    ssr: { noExternal: ['hardkopy'] },
    plugins: [writtenPlugin(), ...plugins],
  });
}

/** Has TSX that makes a page use internal/page/jsx.ts. What dev gives a browser keeps React's own, and
    so does a file that names another JSX runtime, such as Preact's. */
function writtenPlugin(): Plugin {
  const runtime = normalizePath(fileURLToPath(import.meta.resolve('#hardkopy/internal/page/jsx.ts')));
  return {
    name: 'hardkopy-written',
    applyToEnvironment: ({ name }) => name === 'ssr',
    transform(code, id) {
      forgetFile(id);
      const compiled = code.replace(/(["'])react\/jsx-dev-runtime\1/, JSON.stringify(runtime));
      return compiled === code ? null : { code: compiled, map: null };
    },
  };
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
  if (!sitemap || !Array.isArray(sitemap.pages) || typeof sitemap.layout !== 'function') {
    throw new Error(
      `/${sitemapPath} must default-export a Sitemap: { pages, layout } (hardkopy/declaration/sitemap.ts)`,
    );
  }
  return sitemap;
}

/** Gives each page its address, for routeTo. The sitemap has to be loaded, because that's
    where the routes are. */
export const givePagesAddresses = (
  host: ViteDevServer,
  sitemap: Sitemap<unknown>,
  source: SourceModel,
  prefix: string,
  pageAddresses: PageAddresses,
): void => {
  const { root } = host.config;
  const pages = declaredPages(sitemap, root);
  const notFound = declaredNotFound(sitemap, root);
  pageAddresses.give(addressesOfPages({ root, pages, notFound }, source, prefix));
};

/** Where a function of Hardkopy was called in the site, from the stack of an Error that it
    made. */
export function callerIn(host: ViteDevServer, stack: string): WrittenAt | undefined {
  const src = `${normalizePath(resolve(host.config.root, 'src'))}/`;
  for (const line of host.ssrRewriteStacktrace(stack).split('\n')) {
    const [, called = '', at] = /(?:\(|at )([^()]+):(\d+):\d+\)?$/.exec(line) ?? [];
    const path = called.startsWith('file:') ? fileURLToPath(called) : called;
    if (normalizePath(path).startsWith(src)) return { file: path, line: Number(at) };
  }
  return undefined;
}

export async function loadPrerender(host: ViteDevServer): Promise<PrerenderModule> {
  // Resolved as an import, so it finds the .tsx file when the tests run the
  // source, and the compiled .js file when a consumer-project runs the package.
  const file = fileURLToPath(import.meta.resolve('#hardkopy/internal/page/prerender.tsx'));
  return (await host.ssrLoadModule(normalizePath(file))) as PrerenderModule;
}
