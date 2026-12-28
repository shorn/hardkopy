/* One page rendered through the site's layout to the tree of a complete HTML
   document (internal/page-tree.ts), and then changed by the site's transforms. build
   and dev check that tree, and write the page from it.

   renderToStaticMarkup, not renderToString: the page itself carries no
   hydration markers and ships no JS. Islands are the exception, and they
   supply their own markup (build-library/island.tsx) before this pass sees
   them.

   The tooling loads this module through the host, which keeps its React and
   the consumer-project's the same instance (internal/host.ts).

   Whatever runs here reaches the site through internal/render-slot.ts. */
import { renderToStaticMarkup } from 'react-dom/server';
import type { ReactNode } from 'react';
import type { Bundle } from '#hardkopy/declaration/bundle.ts';
import type { BundleAssets } from '#hardkopy/declaration/sitemap.ts';
import { bundlesOf } from '#hardkopy/internal/entries.ts';
import { explained } from '#hardkopy/internal/explained.ts';
import type { RenderedPage, Site, SiteNotFoundPage, SitePage } from '#hardkopy/internal/model.ts';
import { readPage } from '#hardkopy/internal/page-tree.ts';
import { withRender, type Render } from '#hardkopy/internal/render-slot.ts';
import { pageLabel } from '#hardkopy/internal/routes.ts';
import { Written } from '#hardkopy/internal/written.ts';
import { runSiteChecks, runTransforms } from '#hardkopy/internal/transform.ts';

/** What one bundle resolves to on a page. */
export interface ResolvedBundle {
  /** Module script src, or null when the bundle starts nothing (no islands, so
      no entry is emitted for it). */
  script: string | null;
  /** Stylesheet hrefs the bundle's graph carries, as Vite emitted them. */
  stylesheets: readonly string[];
}

/** Resolves a bundle to what its pages must load: hashed paths in a
    production build; in dev, the '/'-prefixed source module with no
    stylesheets (styles arrive through the module). */
export type ResolveBundle = (bundle: Bundle) => ResolvedBundle;

/** Everything that's called inside, such as md links, routeTo and a transform, is
    answered for this site and this page. */
export function prerenderPage(
  site: Site,
  page: SitePage | SiteNotFoundPage,
  resolveBundle: ResolveBundle,
): Promise<RenderedPage> {
  const { metadata, body: Body } = page.declared;
  const resolved = bundlesOf(site.sitemap, page.declared).map(resolveBundle);
  const assets: BundleAssets = {
    scripts: resolved.map((r) => r.script).filter((s) => s !== null),
    // The site's first, deduped: bundles may share an emitted stylesheet.
    stylesheets: [...new Set(resolved.flatMap((r) => r.stylesheets))],
  };

  const render: Render = { site, page, markdownLinks: [], problems: [], written: new Written(), elementOf: new Map(), list: 'transforms', pieceCount: 0 };
  return withRender(render, async () => {
    const tree = readPage(`<!doctype html>${markupOf(page, () => site.sitemap.layout(<Body />, metadata, assets))}`);
    const unchanged = await runTransforms(tree);
    await runSiteChecks(tree);
    const { markdownLinks, problems, written } = render;
    return { ...page, tree, assets, markdownLinks, written, unchanged, problems };
  });
}

function markupOf(page: SitePage | SiteNotFoundPage, layout: () => ReactNode): string {
  try {
    return renderToStaticMarkup(layout());
  } catch (err) {
    throw explained(`[prerender] ${pageLabel(page)}`, err);
  }
}
