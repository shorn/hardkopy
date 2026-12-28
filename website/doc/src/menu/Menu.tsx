/* A sketch, and not a design: Hardkopy can't build this. It's here to find out how a site's
   code should read (/doc/ai/temp/shorn/build-and-browser/principles.md).

   The links to every page. On a phone they slide in when the reader presses a button. The
   script adds that button, so without JavaScript the links are just there.

   The menu and the search box are islands on every page of this site, so every page gets the
   starter from here. A page without an island doesn't need it. */
import { islandStarter } from 'hardkopy/browser/island-starter';
import { routeTo } from 'hardkopy/anywhere/route';
import { Island } from 'hardkopy/build-library/island';
import { PageScript } from 'hardkopy/build-library/page-script';
import type { Metadata } from '#src/metadata.ts';
import { pageGroups } from '#src/page-table.ts';
import { SearchBox } from '#src/search/SearchBox.tsx';
import { repoUrl } from '#src/site.ts';
import { setUpMenu } from './set-up-menu.ts';

export const Menu = ({ current }: { current: Metadata }) => (
  <nav aria-label="Pages">
    <div className="menu">
      <SearchBox />
      <Island startedBy={islandStarter} on="pageScriptStart" runInBrowser={setUpMenu}>
        <div className="menu-links">
          {pageGroups.map(({ title, pages }) => (
            <section key={title}>
              <h2>{title}</h2>
              <ul>
                {pages.map(({ src, metadata }) => (
                  <li key={src.url}>
                    <a href={routeTo(src)} aria-current={metadata === current ? 'page' : undefined}>
                      {metadata.title}
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          <a href={repoUrl}>Source on GitHub</a>
        </div>
      </Island>
    </div>
    <PageScript src={islandStarter} />
  </nav>
);
