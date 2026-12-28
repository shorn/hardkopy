/* What a build checks once every page is rendered and before anything is written, and
   what dev checks for each page that it's asked for.

   A check is a function that's given the model of the site (internal/model.ts) and the
   rendered pages, and returns what's wrong. To add one, write the function and put it
   in the list. In dev it gets one page, and a model without the compiled files, so it
   can't take what's missing there for a mistake. */
import { checkAddresses } from '#hardkopy/internal/check-address.ts';
import { checkFeeds } from '#hardkopy/internal/check-feed.ts';
import { checkIds } from '#hardkopy/internal/check-id.ts';
import { checkIslands } from '#hardkopy/internal/check-island.ts';
import { checkStylesheets } from '#hardkopy/internal/check-stylesheet.ts';
import { lookUp } from '#hardkopy/internal/look-up.ts';
import type { Problem, RenderedPage, Site } from '#hardkopy/internal/model.ts';

type SiteCheck = (site: Site, pages: readonly RenderedPage[]) => readonly Problem[];

const checks: readonly SiteCheck[] = [
  checkSiteUrls,
  checkExternalUrls,
  checkFeeds,
  checkIslands,
  checkIds,
  checkAddresses,
  checkStylesheets,
  // What was found while each page was made, which includes the site's own checks.
  (_site, pages) => pages.flatMap(({ problems }) => problems),
];

/** Every check runs, and the error has everything that they find, because a mistake
    that's only found once another one is fixed costs another build. */
export function runChecks(site: Site, pages: readonly RenderedPage[]): void {
  const problems = checks.flatMap((check) => check(site, pages));
  if (problems.length === 0) return;
  throw new Error(['[compose] the site has problems:', ...linesFor(problems)].join('\n'));
}

/** Says each thing once, with the first few places that it's in: a mistake in the layout
    is on every page. */
export function linesFor(problems: readonly Problem[]): string[] {
  const places = new Map<string, Set<string>>();
  for (const { where, what } of problems) {
    places.set(what, (places.get(what) ?? new Set()).add(where));
  }
  return [...places].map(([what, wheres]) => `  ${firstFew([...wheres])}: ${what}`);
}

const firstFew = (all: readonly string[]): string =>
  all.slice(0, 3).join(', ') + (all.length > 3 ? ` and ${all.length - 3} more` : '');

/** If the address that a build is for could be missing from the list, a broken link
    to it would only be found by the build for that address. */
function checkSiteUrls({ canonicalBase, addresses: [builtFor, ...listed] }: Site): Problem[] {
  const withoutSlash = ({ href }: URL): string => href.replace(/\/+$/, '');
  if (canonicalBase === undefined || listed.some((it) => withoutSlash(it) === withoutSlash(builtFor))) {
    return [];
  }
  const what =
    `this build is for ${canonicalBase}, which isn't in siteUrls in the sitemap — ` +
    `list every address that the site is published at: siteUrls: ['${withoutSlash(builtFor)}']`;
  return [{ where: 'canonicalBase', what }];
}

function checkExternalUrls(site: Site): Problem[] {
  return Object.entries(site.sitemap.externalUrls ?? {}).flatMap(([name, address]) => {
    const { problem } = lookUp(site, address, undefined);
    return problem === undefined ? [] : [{ where: `externalUrls.${name}`, what: `${address} ${problem}` }];
  });
}
