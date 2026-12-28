/* Catches the ways that an island can fail silently in a browser rather than
   loudly:
   - a name that two bundles on one page declare would double-activate, because
     activate claims containers by `data-island` across the whole document
   - a container that no bundle on its page declares would simply never activate */
import { bundlesOf } from '#hardkopy/internal/entries.ts';
import type { Problem, RenderedPage, Site } from '#hardkopy/internal/model.ts';
import { checkedElements } from '#hardkopy/internal/page-tree.ts';
import { pageLabel } from '#hardkopy/internal/routes.ts';

export const checkIslands = (site: Site, pages: readonly RenderedPage[]): Problem[] =>
  pages.flatMap((page) =>
    islandProblems(site, page).map((what) => ({ where: pageLabel(page), what })),
  );

function islandProblems(site: Site, { declared: page, tree }: RenderedPage): string[] {
  const problems: string[] = [];
  const declaredBy = new Map<string, string>();
  for (const bundle of bundlesOf(site.sitemap, page)) {
    for (const name of Object.keys(bundle.islands)) {
      const other = declaredBy.get(name);
      if (other !== undefined) {
        problems.push(
          `island "${name}" is declared by two bundles that this page loads — ${other} and ${bundle.url}`,
        );
      }
      declaredBy.set(name, bundle.url);
    }
  }

  const declared = [...declaredBy.keys()];
  const containers = checkedElements(tree).map(({ properties }) => properties['dataIsland']);
  const uncovered = new Set(containers.filter((name) => typeof name === 'string' && !declaredBy.has(name)));
  if (uncovered.size > 0) {
    problems.push(
      `island container(s) that no bundle on this page declares: ${[...uncovered].join(', ')}. Declared here: ${declared.length ? declared.join(', ') : '(none)'}`,
    );
  }
  return problems;
}
