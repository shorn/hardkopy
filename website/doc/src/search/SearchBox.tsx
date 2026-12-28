/* The search box in the menu. It finds a page by the words in its metadata.

   It does nothing without JavaScript, so global.css hides it then. The links to every page are
   below it anyway. */
import { routeTo } from 'hardkopy/anywhere/route';
import { islandStarter } from 'hardkopy/browser/island-starter';
import { Island } from 'hardkopy/build-library/island';
import { PageScript } from 'hardkopy/build-library/page-script';
import { pageTable } from '#src/page-table.ts';
import { setUpSearch } from './set-up-search.ts';

export const SearchBox = () => (
  <div className="search">
    <Island
      startedBy={islandStarter}
      on="pageScriptStart"
      runInBrowser={setUpSearch}
      props={{ pages: searchablePages() }}
    >
      <input type="search" placeholder="Search" aria-label="Search the pages" />
      <ul aria-live="polite" />
    </Island>
    <PageScript src={islandStarter} />
  </div>
);

const searchablePages = () =>
  pageTable.map(({ src, metadata: { title, description, searchTerms = [] } }) => ({
    address: routeTo(src),
    title,
    searchedText: [title, description, ...searchTerms].join(' '),
  }));
