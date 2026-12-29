/* A clean site whose islands do everything that an island can. Each one's function says what
   it shows. Some tests put a mistake in a copy. */
import type { ReactNode } from 'react';
import type { PageAssets, Sitemap } from '#hardkopy/declaration/sitemap.ts';
import * as home from './home.tsx';
import * as other from './other.tsx';
import siteCss from './site.css';

const layout = (body: ReactNode, { title }: { title: string }, { stylesheets }: PageAssets): ReactNode => (
  <html lang="en">
    <head>
      <title>{title}</title>
      {stylesheets.map((href) => (
        <link key={href} rel="stylesheet" href={href} />
      ))}
    </head>
    <body>{body}</body>
  </html>
);

export default {
  siteUrls: ['https://site.example/docs'],
  pages: [
    { route: '/', ...home },
    { route: '/other', ...other },
  ],
  layout,
  stylesheets: [siteCss],
} satisfies Sitemap<{ title: string }>;
