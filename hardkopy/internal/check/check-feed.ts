/* Checks the links of the feeds, as those on a page are checked. The rest of a feed is
   checked when it's written (internal/site/document.ts). */
import { whyWrongLink } from '#hardkopy/internal/check/check-address.ts';
import { idsOf } from '#hardkopy/internal/check/check-id.ts';
import { entryAddress } from '#hardkopy/internal/site/document.ts';
import { likelyInSitemap } from '#hardkopy/internal/check/source-place.ts';
import type { Problem, RenderedPage, Site } from '#hardkopy/internal/site/site-model.ts';
import type { SourceModel } from '#hardkopy/internal/source/source-model.ts';

export function checkFeeds(site: Site, pages: readonly RenderedPage[], source: SourceModel): Problem[] {
  const idsByRoute = idsOf(pages);
  return (site.sitemap.feeds ?? []).flatMap(({ path, entries }) =>
    entries.flatMap(({ title, link }) => {
      if (link === undefined) return [];
      const address = entryAddress(link, site.addresses[0]);
      const problem = whyWrongLink(site, address, undefined, idsByRoute);
      if (problem === undefined) return [];
      return [{ where: `feed ${path}`, what: `entry "${title}": link ${address} ${problem}`, place: likelyInSitemap(site, source, link) }];
    }),
  );
}
