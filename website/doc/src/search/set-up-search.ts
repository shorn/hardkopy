/* What the search box does in the reader's browser. Its HTML is in SearchBox.tsx. */
import { browserFunction } from 'hardkopy/browser/browser-function';

export interface SearchablePage {
  address: string;
  title: string;
  /** Everything that a search looks through, the title included. */
  searchedText: string;
}

/** Lists the pages that match, each time the reader types something. */
export const setUpSearch = browserFunction<{ pages: readonly SearchablePage[] }>(
  import.meta,
  (island, { pages }) => {
    const input = island.querySelector('input');
    const results = island.querySelector('ul');
    if (!input || !results) throw new Error('the search box needs an <input> and a <ul>');

    const showResults = () => {
      results.replaceChildren(...findPages(pages, input.value).map(resultItem));
    };

    input.addEventListener('input', showResults);
    // The reader may have typed something before this ran, or come back to the page.
    showResults();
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
