/* Checks the links of the feeds, as those on a page are checked. The rest of a feed is
   checked when it's written (internal/document.ts). */
import { whyWrongLink } from '#hardkopy/internal/check-address.ts';
import { idsOf } from '#hardkopy/internal/check-id.ts';
import { entryAddress } from '#hardkopy/internal/document.ts';
import { likelyInSitemap } from '#hardkopy/internal/source-place.ts';
import type { Problem, RenderedPage, Site } from '#hardkopy/internal/model.ts';

export function checkFeeds(site: Site, pages: readonly RenderedPage[]): Problem[] {
  const idsByRoute = idsOf(pages);
  return (site.sitemap.feeds ?? []).flatMap(({ path, entries }) =>
    entries.flatMap(({ title, link }) => {
      if (link === undefined) return [];
      const address = entryAddress(link, site.addresses[0]);
      const problem = whyWrongLink(site, address, undefined, idsByRoute);
      if (problem === undefined) return [];
      return [{ where: `feed ${path}`, what: `entry "${title}": link ${address} ${problem}`, place: likelyInSitemap(site, link) }];
    }),
  );
}
