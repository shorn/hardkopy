/* What a build checks once every page is rendered and before anything is written, and
   what dev checks for each page that it's asked for.

   A check is a function that's given the model of the site (internal/site/site-model.ts), the
   rendered pages and the source-model (internal/source/source-model.ts), and returns what's wrong. To add one, write the function and put it
   in the list. In dev it gets one page, and a model without the compiled files, so it
   can't take what's missing there for a mistake.

   A check here is about how the site fits together. Hardkopy isn't an HTML validator, and
   goal.md says where a check of the HTML itself belongs ("What Hardkopy doesn't check"). */
import { checkAddresses } from '#hardkopy/internal/check/check-address.ts';
import { checkFeeds } from '#hardkopy/internal/check/check-feed.ts';
import { checkIds } from '#hardkopy/internal/check/check-id.ts';
import { checkIslands } from '#hardkopy/internal/check/check-island.ts';
import { checkStylesheets } from '#hardkopy/internal/check/check-stylesheet.ts';
import { lookUp } from '#hardkopy/internal/site/look-up.ts';
import type { Problem, RenderedPage, Site } from '#hardkopy/internal/site/site-model.ts';
import type { SourceModel } from '#hardkopy/internal/source/source-model.ts';
import { likelyInSitemap, type SourcePlace } from '#hardkopy/internal/check/source-place.ts';

type SiteCheck = (site: Site, pages: readonly RenderedPage[], source: SourceModel) => readonly Problem[];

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
export function runChecks(site: Site, pages: readonly RenderedPage[], source: SourceModel): void {
  const problems = checks.flatMap((check) => check(site, pages, source));
  if (problems.length === 0) return;
  throw new Error(['[compose] the site has problems:', ...linesFor(problems)].join('\n'));
}

/** Says each thing once, with the first few pages that it's on: a mistake in the layout is
    on every page. Where it comes from is on the lines below. */
export function linesFor(problems: readonly Problem[]): string[] {
  const byWhat = new Map<string, Problem[]>();
  for (const problem of problems) {
    byWhat.set(problem.what, [...(byWhat.get(problem.what) ?? []), problem]);
  }
  return [...byWhat].flatMap(([what, same]) => [
    `  ${firstFew([...new Set(same.map(({ where }) => where))])}: ${what}`,
    ...placeLines(same.flatMap(({ place }) => place ?? [])),
  ]);
}

function placeLines(places: readonly SourcePlace[]): string[] {
  const all = (part: keyof SourcePlace): string[] => [...new Set(places.flatMap((place) => place[part] ?? []))];
  const known = all('known');
  const guesses = all('guesses').filter((guess) => !known.some((line) => guess.startsWith(`${line} `)));
  return [
    ...known.map((line) => `      at ${line}`),
    ...all('element').map((line) => `      ${line}`),
    ...all('passedIn').map((line) => `      passed in at ${line}`),
    ...(guesses.length === 0 ? [] : ['      probably from:', ...guesses.map((line) => `        ${line}`)]),
  ];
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

function checkExternalUrls(site: Site, _pages: readonly RenderedPage[], source: SourceModel): Problem[] {
  return Object.entries(site.sitemap.externalUrls ?? {}).flatMap(([name, address]) => {
    const { problem } = lookUp(site, address, undefined);
    return problem === undefined ? [] : [{ where: `externalUrls.${name}`, what: `${address} ${problem}`, place: likelyInSitemap(site, source, address) }];
  });
}
