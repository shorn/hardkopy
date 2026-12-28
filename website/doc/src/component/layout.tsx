import type { ReactNode } from 'react';
import { islandStarter } from 'hardkopy/browser/island-starter';
import { PageScript } from 'hardkopy/build-library/page-script';
import { routeTo } from 'hardkopy/build-library/route';
import type { BundleAssets } from 'hardkopy/declaration/sitemap';
import { feed } from '#src/feed.ts';
import type { Metadata } from '#src/metadata.ts';
import { pageGroups } from '#src/page-table.ts';
import { SearchBox } from '#src/search/SearchBox.tsx';
import { canonicalBase, repoUrl, siteTitle } from '#src/site.ts';

function Menu({ current }: { current: Metadata }) {
  return (
    <nav aria-label="Pages">
      <div className="menu">
        <SearchBox />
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
    </nav>
  );
}

const tabTitle = (title: string): string =>
  title === siteTitle ? siteTitle : `${title} - ${siteTitle}`;

export const layout = (body: ReactNode, metadata: Metadata, assets: BundleAssets): ReactNode => (
  <html lang="en">
    <head>
      <meta charSet="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <title>{tabTitle(metadata.title)}</title>
      <meta name="description" content={metadata.description} />
      <link
        rel="alternate"
        type="application/atom+xml"
        title={feed.title}
        href={canonicalBase + feed.path}
      />
      {assets.stylesheets.map((href) => (
        <link key={href} rel="stylesheet" href={href} />
      ))}
    </head>
    <body>
      <Menu current={metadata} />
      <main>{body}</main>
      {/* A sketch: this script calls the function of each island on the page. */}
      <PageScript src={islandStarter} />
      {assets.scripts.map((src) => (
        <script key={src} type="module" src={src} />
      ))}
    </body>
  </html>
);
