/* Compiles a site to a static artifact. build() is the whole of it, in order:
   everything that the site publishes is put into a model of the site
   (internal/model.ts), the pages are rendered and checked against that, and only
   then is anything written to out/site/. So a build that's refused leaves the
   last good site there.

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

export interface BuildOptions {
  /** Absolute path of the consumer-project's root — the Vite root; src/, out/ and
      public/ live under it (the folder convention, rules.md). */
  root: string;
  /** Root-relative module path of the site's sitemap (no leading slash),
      e.g. 'src/sitemap.tsx' — the module whose default export is the site's
      root declaration. A bootstrap reference: it is a string because it names
      the program's root, before the typed world exists (rules.md). */
  sitemap: string;
  /** The address the site is published at, e.g. 'https://kopi.cloud', or
      'https://shorn.github.io/hardkopy' for a site in a folder of its domain.
      Present = the build derives sitemap.xml, every declared route absolute
      against it, and any declared feeds. Absent = no sitemap.xml, and declared
      feeds are fatal — the deploy crawlers must not index omits it
      deliberately.
      The folder, '/hardkopy' above, is the site's prefix. The build puts it in
      front of every URL it writes, and refuses a typed URL that lacks it, so
      the output works at this address and at no other. A site with a prefix
      can't omit this option, and gives the same address to dev() and
      preview(). This also decides Vite's `base`, whatever vite.config says.
      It has to be one of the sitemap's siteUrls. */
  canonicalBase?: string;
  /** robots.txt content, e.g. 'User-agent: *\nDisallow:'. A per-deploy fact
      like canonicalBase — the do-not-index deploy declares disallow-all here.
      Present = the build emits it (trailing newline ensured) and, when
      canonicalBase is present, appends the derived absolute `Sitemap:` line —
      content carrying its own is fatal, as is an existing public/robots.txt
      (the file has one owner). Absent = no robots.txt, unless public/ ships
      one verbatim. */
  robots?: string;
}

export async function build(cfg: BuildOptions): Promise<void> {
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
