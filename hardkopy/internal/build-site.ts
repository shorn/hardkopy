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
import { compileBundles } from '#hardkopy/internal/compile-bundles.ts';
import { listBundles, bundleEntry } from '#hardkopy/internal/entries.ts';
import { createHost, loadPrerender, loadSitemap, markdownIn } from '#hardkopy/internal/host.ts';
import { imageModulesPlugin, type ImageCollection } from '#hardkopy/internal/image-modules.ts';
import type { RenderedPage, Site } from '#hardkopy/internal/model.ts';
import { pageText } from '#hardkopy/internal/page-tree.ts';
import { makeSite } from '#hardkopy/internal/site.ts';
import { sourceFilesOf } from '#hardkopy/internal/source-files.ts';
import { writeSite } from '#hardkopy/internal/write-site.ts';
import type { BuildOptions } from '#hardkopy/tooling/build.ts';

export async function buildSite(cfg: BuildOptions): Promise<void> {
  // The host is created BEFORE anything is compiled (the sitemap declares the
  // bundles), and creating it sets NODE_ENV=development when unset (vite
  // 8.0.16) — which would silently switch the client build to development
  // React (~2x the size, jsxDEV). Pin production first, exactly as `vite build`
  // itself would when NODE_ENV is unset; an explicitly set NODE_ENV still wins.
  process.env['NODE_ENV'] ??= 'production';
  const { root, canonicalBase, robots } = cfg;
  const prefix = prefixOf(canonicalBase);
  // Filled by the plugin, in the host for an image that a page imports, and in
  // compileBundles for one that a script does.
  const images: ImageCollection = new Map();
  const imagePlugin = imageModulesPlugin(root, images, prefix);

  let site: Site;
  let pages: RenderedPage[];
  const host = await createHost(root, prefix, 'warn', [imagePlugin]);
  try {
    const sitemap = await loadSitemap(host, cfg.sitemap);
    const entries = listBundles(sitemap).map((bundle) => bundleEntry(root, bundle));
    const compiled = await compileBundles(root, resolve(root, 'out', 'compiled'), entries, prefix, [imagePlugin]);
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
    pages = [];
    for (const page of [...site.pages, ...(site.notFound ? [site.notFound] : [])]) {
      // compileBundles has refused a bundle that it has no files for.
      pages.push(await prerenderPage(site, page, (bundle) => compiled.byUrl.get(bundle.url)!));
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
