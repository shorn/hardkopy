/* Everything that build() does once the site's types are checked (tooling/build.ts), in
   order: everything that the site publishes is put into a model of the site
   (internal/model.ts), the pages are rendered and checked against that, and only
   then is anything written to out/site/. So a build that's refused leaves the
   last good site there.

   It's apart from build() for the tests. Their fixtures have no tsconfig.json, and some have
   a type error on purpose, to show what the rest of the build does with it
   (doc/code/testing.md).

   No JSX in this file. The tests run this source on bare node, which strips
   types and cannot compile JSX; the prerender machinery is JSX and runs
   inside the host instead. */
import { resolve } from 'node:path';
import { printAccount } from '#hardkopy/internal/account.ts';
import { prefixOf } from '#hardkopy/internal/address.ts';
import { runChecks } from '#hardkopy/internal/check.ts';
import { browserExports, browserFilesOf, fileOf, stylesheetsOf } from '#hardkopy/internal/browser-export.ts';
import { compile } from '#hardkopy/internal/compile.ts';
import { createHost, givePagesAddresses, loadPrerender, loadSitemap, markdownIn } from '#hardkopy/internal/host.ts';
import type { ImageCollection } from '#hardkopy/internal/image-modules.ts';
import type { RenderedPage, Site } from '#hardkopy/internal/model.ts';
import { PageAddresses } from '#hardkopy/internal/page-address.ts';
import { pageText } from '#hardkopy/internal/page-tree.ts';
import { hardkopyPlugins } from '#hardkopy/internal/plugin.ts';
import { makeSite } from '#hardkopy/internal/site.ts';
import { sourceFilesOf } from '#hardkopy/internal/source-files.ts';
import { writeSite } from '#hardkopy/internal/write-site.ts';
import type { BuildOptions } from '#hardkopy/tooling/build.ts';

export async function buildSite(cfg: BuildOptions): Promise<void> {
  // The host is created BEFORE anything is compiled (the site's modules say what
  // to compile), and creating it sets NODE_ENV=development when unset (vite
  // 8.0.16) — which would silently switch the client build to development
  // React (~2x the size, jsxDEV). Pin production first, exactly as `vite build`
  // itself would when NODE_ENV is unset; an explicitly set NODE_ENV still wins.
  process.env['NODE_ENV'] ??= 'production';
  const { root, canonicalBase, robots } = cfg;
  const prefix = prefixOf(canonicalBase);
  // Filled by the plugin, in the host for an image that a page imports, and in
  // compile for one that a script does.
  const images: ImageCollection = new Map();
  const pageAddresses = new PageAddresses();
  const plugins = hardkopyPlugins(root, prefix, images, pageAddresses);

  let site: Site;
  let pages: RenderedPage[];
  const host = await createHost(root, prefix, 'warn', plugins);
  try {
    const sitemap = await loadSitemap(host, cfg.sitemap);
    givePagesAddresses(host, sitemap, prefix, pageAddresses);
    const exported = browserExports(host, pageAddresses);
    const stylesheets = stylesheetsOf(sitemap, ...sitemap.pages, sitemap.notFound ?? {});
    const inputs = new Set([
      ...exported.filter(({ problem }) => problem === undefined).map(({ module }) => module),
      ...stylesheets.map(fileOf),
    ]);
    const compiled = await compile(root, resolve(root, 'out', 'compiled'), [...inputs], prefix, plugins);
    site = await makeSite({
      root,
      sitemap,
      canonicalBase,
      robots,
      images,
      markdownIn: (src) => markdownIn(host, src),
      source: sourceFilesOf(host, cfg.sitemap),
      compiled: compiled.files,
    });
    const { prerenderPage } = await loadPrerender(host);
    const browserFiles = browserFilesOf(exported, compiled.as);
    pages = [];
    for (const page of [...site.pages, ...(site.notFound ? [site.notFound] : [])]) {
      pages.push(await prerenderPage(site, page, browserFiles, (sheet) => compiled.as(fileOf(sheet)).address));
    }
  } catch (err) {
    // Vite compiled the site's files, so the lines in the stack aren't those of the source.
    if (err instanceof Error) host.ssrFixStacktrace(err);
    throw err;
  } finally {
    // Before out/site/ is replaced, because the host watches everything under the
    // root.
    await host.close();
  }
  runChecks(site, pages);
  await writeSite(resolve(root, 'out', 'site'), [
    ...pages.map(({ file, tree }) => ({ file, content: { text: pageText(tree) } })),
    ...site.redirects,
    ...site.files,
  ]);
  printAccount(site, pages);
}
