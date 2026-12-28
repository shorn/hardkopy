/* A sketch, and not a design: Hardkopy can't build this. It's here to find out how a site's
   code should read (/doc/ai/temp/shorn/build-and-browser/principles.md).

   The search box in the menu. It finds a page by the words in its metadata, and by all of
   its text once the reader asks for that. */
import { islandStarter } from 'hardkopy/browser/island-starter';
import { Island } from 'hardkopy/build-library/island';
import { routeTo } from 'hardkopy/anywhere/route';
import { pageTable } from '#src/page-table.ts';
import { textIn } from './searchable-page.ts';
import { setUpSearch } from './set-up-search.ts';

export const SearchBox = () => (
  <Island
    startedBy={islandStarter}
    on="pageScriptStart"
    runInBrowser={setUpSearch}
    props={{ pages: searchablePages() }}
  >
    <input type="search" placeholder="Search" aria-label="Search the pages" />
    <button type="button">Search the full text</button>
    <ul aria-live="polite" />
  </Island>
);

const searchablePages = () =>
  pageTable.map(({ src, metadata }) => ({
    address: routeTo(src),
    title: metadata.title,
    searchedText: textIn(metadata),
  }));
