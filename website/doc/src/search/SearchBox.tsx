/* The search box above the menu. It finds any page of the site by the words in its
   metadata.

   It does nothing without JavaScript, so global.css hides it then. The menu is below it
   anyway. */
import { routeTo } from 'hardkopy/build-library/route';
import { islandStarter, pageScriptStart } from 'hardkopy/browser/island-starter';
import { Island } from 'hardkopy/build-library/island';
import { PageScript } from 'hardkopy/build-library/page-script';
import { pages } from '#src/sitemap.tsx';
import { setUpSearch } from './set-up-search.ts';

export const SearchBox = () => (
  <div className="search">
    <Island
      startedBy={islandStarter}
      on={pageScriptStart}
      runInBrowser={setUpSearch}
      props={{ pages: searchablePages() }}
    >
      <input type="search" placeholder="Search" aria-label="Search the pages" />
      <ul aria-live="polite" />
    </Island>
    <PageScript src={islandStarter} />
  </div>
);

/** The sitemap imports the layout, and so this file. That's why `pages` can only be read in a
    function: it isn't there yet while the files are loading. */
const searchablePages = () =>
  pages.map(({ src, metadata: { title, description, searchTerms = [] } }) => ({
    address: routeTo(src),
    title,
    searchedText: [title, description, ...searchTerms].join(' '),
  }));
