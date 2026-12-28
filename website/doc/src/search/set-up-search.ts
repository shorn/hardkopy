/* A sketch, and not a design: Hardkopy can't build this. It's here to find out how a site's
   code should read (/doc/ai/temp/shorn/build-and-browser/principles.md).

   What the search box does in the reader's browser. Its HTML is in SearchBox.tsx. */
import { browserFunction } from 'hardkopy/browser/browser-function';
import { fullSearchIndex } from './full-search-index.ts';
import type { SearchablePage } from './searchable-page.ts';

/** Lists the pages that match, each time the reader types something. The button downloads the
    full text of every page, and the search uses that from then on. */
export const setUpSearch = browserFunction<{ pages: readonly SearchablePage[] }>(
  import.meta,
  (island, { pages }) => {
    const input = island.querySelector('input');
    const fullTextButton = island.querySelector('button');
    const results = island.querySelector('ul');
    if (!input || !fullTextButton || !results) {
      throw new Error('the search box needs an <input>, a <button> and a <ul>');
    }

    let searchedPages = pages;
    const showResults = () => {
      results.replaceChildren(...findPages(searchedPages, input.value).map(resultItem));
    };

    input.addEventListener('input', showResults);

    // The optional extra (full-search-index.ts).
    fullTextButton.addEventListener('click', async () => {
      searchedPages = await fullSearchIndex.load();
      fullTextButton.hidden = true;
      showResults();
    });
  },
);

/** The pages that have every word that the reader typed, or the start of it. */
function findPages(pages: readonly SearchablePage[], typed: string): SearchablePage[] {
  const typedWords = wordsIn(typed);
  if (typedWords.length === 0) return [];
  return pages.filter(({ searchedText }) => {
    const pageWords = wordsIn(searchedText);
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
