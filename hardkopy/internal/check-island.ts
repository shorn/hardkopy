/* Catches the ways that an island can fail silently in a browser rather than
   loudly:
   - a name that two bundles on one page declare would double-activate, because
     activate claims containers by `data-island` across the whole document
   - a container that no bundle on its page declares would simply never activate */
import { bundlesOf } from '#hardkopy/internal/entries.ts';
import type { Problem, RenderedPage, Site } from '#hardkopy/internal/model.ts';
import { checkedElements } from '#hardkopy/internal/page-tree.ts';
import { likelyPlaces, madeFor, placesOf, type SourcePlace } from '#hardkopy/internal/source-place.ts';
import { pageLabel } from '#hardkopy/internal/routes.ts';

export const checkIslands = (site: Site, pages: readonly RenderedPage[]): Problem[] =>
  pages.flatMap((page) =>
    islandProblems(site, page).map((problem) => ({ where: pageLabel(page), ...problem })),
  );

function islandProblems(site: Site, rendered: RenderedPage): Omit<Problem, 'where'>[] {
  const { declared: page, tree } = rendered;
  const problems: Omit<Problem, 'where'>[] = [];
  const declaredBy = new Map<string, string>();
  for (const bundle of bundlesOf(site.sitemap, page)) {
    for (const name of Object.keys(bundle.islands)) {
      const other = declaredBy.get(name);
      if (other !== undefined) {
        problems.push({
          what: `island "${name}" is declared by two bundles that this page loads — ${other} and ${bundle.url}`,
        });
      }
      declaredBy.set(name, bundle.url);
    }
  }

  const declared = [...declaredBy.keys()];
  const containers = checkedElements(tree).map(({ properties }) => properties['dataIsland']);
  const uncovered = new Set(containers.filter((name) => typeof name === 'string' && !declaredBy.has(name)));
  if (uncovered.size > 0) {
    problems.push({
      what: `island container(s) that no bundle on this page declares: ${[...uncovered].join(', ')}. Declared here: ${declared.length ? declared.join(', ') : '(none)'}`,
      place: placeOfIslands(site, rendered, uncovered),
    });
  }
  return problems;
}

/** The name is given to <Island>, or to an element that the site makes itself. The one that's
    given to reactIsland isn't in any TSX, so there's only a guess for that. */
function placeOfIslands(site: Site, page: RenderedPage, names: ReadonlySet<unknown>): SourcePlace {
  const made = madeFor(site, page.written).filter(({ component, props }) =>
    names.has(component === 'Island' ? props['name'] : props['data-island']),
  );
  if (made.length > 0) return { known: placesOf(site, made) };
  return [...names].map((name) => likelyPlaces(site, page, String(name)))[0] ?? {};
}
