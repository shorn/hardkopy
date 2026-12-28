/* Catches what would leave an island dead in a reader's browser, with nothing on the page to
   show it. */
import type { MadeIsland, Problem, RenderedPage, Site } from '#hardkopy/internal/model.ts';
import { checkedElements } from '#hardkopy/internal/page-tree.ts';
import { madeFor, placesOf } from '#hardkopy/internal/source-place.ts';
import { pageLabel } from '#hardkopy/internal/routes.ts';

export const checkIslands = (site: Site, pages: readonly RenderedPage[]): Problem[] =>
  pages.flatMap((page) => {
    const elements = checkedElements(page.tree);
    const scripts = new Set(elements.map(({ tagName, properties }) => tagName === 'script' && properties['src']));
    // A transform can take an island off the page, and then nothing is wrong with it.
    const onPage = new Set(elements.map(({ properties }) => properties['dataIsland']));
    return page.islands
      .filter(({ name }) => onPage.has(name))
      .flatMap((island) =>
        [island.problem, scripts.has(island.starter) ? undefined : noStarter]
          .filter((problem) => problem !== undefined)
          .map((problem) => ({
            where: pageLabel(page),
            what: `the island ${island.name} can't start: ${problem}`,
            place: { known: placesOf(site, whereMade(site, page, island)) },
          })),
      );
  });

const noStarter =
  "the script that starts it isn't on the page. Add <PageScript src={…} /> to the page, with the starter that the " +
  'island has in startedBy';

const whereMade = (site: Site, page: RenderedPage, { given }: MadeIsland) =>
  madeFor(site, page.written).filter(({ props }) => props === given);
