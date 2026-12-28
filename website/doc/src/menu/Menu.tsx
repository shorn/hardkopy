/* The search box and the links to every page. On a phone, a button opens the links.

   The links are a popover, so the browser opens and closes them, and the menu needs no script.
   On a big screen global.css always shows them, and hides the buttons. */
import { routeTo } from 'hardkopy/anywhere/route';
import type { Metadata } from '#src/metadata.ts';
import { pageGroups } from '#src/page-table.ts';
import { SearchBox } from '#src/search/SearchBox.tsx';
import { repoUrl } from '#src/site.ts';

const linksId = 'menu-links';

export const Menu = ({ current }: { current: Metadata }) => (
  <nav aria-label="Pages">
    <div className="menu">
      <SearchBox />
      <button type="button" className="menu-button" popoverTarget={linksId}>
        Menu
      </button>
      <div id={linksId} popover="auto">
        <button
          type="button"
          className="menu-button"
          popoverTarget={linksId}
          popoverTargetAction="hide"
        >
          Close
        </button>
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
    </div>
  </nav>
);
