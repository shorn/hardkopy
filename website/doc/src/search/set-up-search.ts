/* A sketch, and not a design: Hardkopy can't build this. It's here to find out how a site's
   code should read (/doc/ai/temp/shorn/build-and-browser/principles.md).

   What the search box does in the reader's browser. Its HTML is in SearchBox.tsx. */
import { runsInBrowser } from 'hardkopy/browser/runs-in-browser';

interface SearchablePage {
  address: string;
  title: string;
  searchTerms: readonly string[];
}

/** Lists the pages that match, each time the reader types something. */
export const setUpSearch = runsInBrowser<{ pages: readonly SearchablePage[] }>(
  (island, { pages }) => {
    const input = island.querySelector('input');
    const results = island.querySelector('ul');
    if (!input || !results) throw new Error('the search box needs an <input> and a <ul>');

    input.addEventListener('input', () => {
      results.replaceChildren(...findPages(pages, input.value).map(resultItem));
    });
  },
);

/** The pages that have every word that the reader typed, or the start of it. */
function findPages(pages: readonly SearchablePage[], typed: string): SearchablePage[] {
  const typedWords = wordsIn(typed);
  if (typedWords.length === 0) return [];
  return pages.filter(({ title, searchTerms }) => {
    const pageWords = wordsIn([title, ...searchTerms].join(' '));
    return typedWords.every((typedWord) => pageWords.some((word) => word.startsWith(typedWord)));
  });
}

const wordsIn = (text: string): string[] => text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];

function resultItem({ address, title }: SearchablePage): HTMLLIElement {
  const link = document.createElement('a');
  link.href = address;
  link.textContent = title;
  const item = document.createElement('li');
  item.append(link);
  return item;
}
