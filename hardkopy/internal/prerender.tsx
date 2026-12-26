/* One page rendered through the site's shell to a complete HTML document,
   then checked against what its lineage declares.

   renderToStaticMarkup, not renderToString: the page itself carries no
   hydration markers and ships no JS. Islands are the exception, and they
   supply their own markup (build-library/island.tsx) before this pass sees
   them.

   The tooling loads this module through the host, which keeps its React and
   the consumer-project's the same instance (internal/host.ts).

   The highlighter arrives through context rather than as an argument, so a
   consumer-project's code-block component can reach it without every component in
   between passing it down. The route table arrives through internal/routes.ts's
   render slot instead (why not context: decisions.md). */
import { renderToStaticMarkup } from 'react-dom/server';
import { HighlightContext, type HighlightFn } from '#hardkopy/build-library/highlight.ts';
import type { FC } from 'react';
import type { Pack } from '#hardkopy/declaration/pack.ts';
import type { PackAssets, Sitemap } from '#hardkopy/declaration/sitemap.ts';
import { lineagePacks } from '#hardkopy/internal/entries.ts';
import { withHeadingIds } from '#hardkopy/internal/heading-id.ts';
import { withIslandIds } from '#hardkopy/internal/island-id.ts';
import { checkIslands } from '#hardkopy/internal/islands-check.ts';
import {
  routeToOutFile,
  withRouteTable,
  type RouteEntry,
  type RouteTable,
} from '#hardkopy/internal/routes.ts';

/** What one pack resolves to on a page. */
export interface ResolvedPack {
  /** Module script src, or null when the pack starts nothing (no islands, so
      no entry is emitted for it). */
  script: string | null;
  /** Stylesheet hrefs the pack's graph carries (bundler-emitted). */
  stylesheets: readonly string[];
}

export interface PrerenderOptions {
  highlight: HighlightFn;
  /** Resolves a pack to what its pages must load: hashed bundle paths in a
      production build; in dev, the '/'-prefixed source module with no
      stylesheets (styles arrive through the module). */
  resolvePack: (pack: Pack) => ResolvedPack;
  /** The compile's route table (internal/routes.ts): everything rendered
      inside — md links, routeTo — resolves against it. */
  routes: RouteTable<unknown>;
}

export interface RenderedPage {
  route: string;
  outFile: string;
  html: string;
  /** The page's resolved packs (script + stylesheet lists may be empty). */
  assets: PackAssets;
}

export function prerenderPage<Metadata>(
  sitemap: Sitemap<Metadata>,
  entry: RouteEntry<Metadata>,
  opts: PrerenderOptions,
): RenderedPage {
  const { metadata, body, pack } = entry.page;
  return renderPage(sitemap, entry.route, routeToOutFile(entry.route), metadata, body, pack, opts);
}

/** The declared unknown-route page, or null without one. '/404' names it in
    diagnostics; the emitted file is 404.html and no route serves it. */
export function prerenderNotFound<Metadata>(
  sitemap: Sitemap<Metadata>,
  opts: PrerenderOptions,
): RenderedPage | null {
  const notFound = sitemap.notFound;
  if (notFound === undefined) return null;
  return renderPage(sitemap, '/404', '404.html', notFound.metadata, notFound.body, notFound.pack, opts);
}

function renderPage<Metadata>(
  sitemap: Sitemap<Metadata>,
  route: string,
  outFile: string,
  metadata: Metadata,
  Body: FC,
  pack: Pack | undefined,
  opts: PrerenderOptions,
): RenderedPage {
  const lineage = lineagePacks(sitemap, { pack });
  const resolved = lineage.map(opts.resolvePack);
  const assets: PackAssets = {
    scripts: resolved.map((r) => r.script).filter((s) => s !== null),
    // Lineage order, deduped: packs may share an emitted stylesheet.
    stylesheets: [...new Set(resolved.flatMap((r) => r.stylesheets))],
  };

  // The shell is called in here too, because it may use routeTo itself and not
  // only through a component.
  const render = (): string =>
    withIslandIds(() =>
      renderToStaticMarkup(
        <HighlightContext.Provider value={opts.highlight}>
          {sitemap.shell(<Body />, metadata, assets)}
        </HighlightContext.Provider>,
      ),
    );
  const html = `<!doctype html>\n${withRouteTable(opts.routes, () => withHeadingIds(render))}`;
  checkIslands(route, html, lineage);

  return { route, outFile, html, assets };
}
