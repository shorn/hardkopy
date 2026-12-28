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
import type { Root } from 'hast';
import type { Stylesheet } from '#hardkopy/declaration/stylesheet.ts';
import { stylesheetsOf, type BrowserFiles } from '#hardkopy/internal/browser-export.ts';
import { explained } from '#hardkopy/internal/explained.ts';
import type { Loads, RenderedPage, Site, SiteNotFoundPage, SitePage } from '#hardkopy/internal/model.ts';
import { checkedElements, readPage } from '#hardkopy/internal/page-tree.ts';
import { withRender, type Render } from '#hardkopy/internal/render-slot.ts';
import { pageLabel } from '#hardkopy/internal/routes.ts';
import { Written } from '#hardkopy/internal/written.ts';
import { runSiteChecks, runTransforms } from '#hardkopy/internal/transform.ts';

/** Everything that's called inside, such as md links, islands and a transform, is
    answered for this site and this page. */
export function prerenderPage(
  site: Site,
  page: SitePage | SiteNotFoundPage,
  browserFiles: BrowserFiles,
  addressOf: (stylesheet: Stylesheet) => string,
): Promise<RenderedPage> {
  const { metadata, body: Body } = page.declared;
  const stylesheets = stylesheetsOf(site.sitemap, page.declared).map(addressOf);
  const render: Render = {
    site,
    page,
    browserFiles,
    islands: [],
    markdownLinks: [],
    problems: [],
    written: new Written(),
    elementOf: new Map(),
    list: 'transforms',
    pieceCount: 0,
  };
  return withRender(render, async () => {
    const tree = readPage(`<!doctype html>${markupOf(page, () => site.sitemap.layout(<Body />, metadata, { stylesheets }))}`);
    const unchanged = await runTransforms(tree);
    await runSiteChecks(tree);
    const { islands, markdownLinks, problems, written } = render;
    const loads: Loads = { scripts: scriptsOn(tree, browserFiles), stylesheets };
    return { ...page, tree, loads, islands, markdownLinks, written, unchanged, problems };
  });
}

function markupOf(page: SitePage | SiteNotFoundPage, layout: () => ReactNode): string {
  try {
    return renderToStaticMarkup(layout());
  } catch (err) {
    throw explained(`[prerender] ${pageLabel(page)}`, err);
  }
}

/** What's on the page once the transforms have run. A site can have scripts that aren't
    Hardkopy's, and those aren't among them. */
function scriptsOn(tree: Root, browserFiles: BrowserFiles): string[] {
  const compiled = new Set([...browserFiles.values()].flatMap((file) => ('address' in file ? file.address : [])));
  const named = checkedElements(tree).flatMap(({ tagName, properties }) =>
    tagName === 'script' ? properties['src'] : properties['dataScript'],
  );
  return [...new Set(named)].filter((address) => typeof address === 'string').filter((address) => compiled.has(address));
}
