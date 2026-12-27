import type { ReactNode } from 'react';
import { routeTo } from 'hardkopy/build-library/route';
import type { PackAssets } from 'hardkopy/declaration/sitemap';
import type { Metadata } from '#src/metadata.ts';
import { pageGroups } from '#src/page-table.ts';
import { repoUrl, siteTitle } from '#src/site.ts';

function Menu({ current }: { current: Metadata }) {
  return (
    <nav aria-label="Pages">
      <div className="menu">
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

export const shell = (body: ReactNode, metadata: Metadata, assets: PackAssets): ReactNode => (
  <html lang="en">
    <head>
      <meta charSet="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <title>{tabTitle(metadata.title)}</title>
      <meta name="description" content={metadata.description} />
      {assets.stylesheets.map((href) => (
        <link key={href} rel="stylesheet" href={href} />
      ))}
    </head>
    <body>
      <Menu current={metadata} />
      <main>{body}</main>
      {assets.scripts.map((src) => (
        <script key={src} type="module" src={src} />
      ))}
    </body>
  </html>
);
