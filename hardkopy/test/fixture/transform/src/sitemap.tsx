/* A site whose pages are changed by transforms (declaration/transform.tsx). The page
   has what a transform can get wrong: links that are written in every way, an element
   without children, a drawing, a table, and two islands. The transforms are in
   transform.tsx, and most tests write their own there. */
import type { ReactNode } from 'react';
import type { BundleAssets, Sitemap } from '#hardkopy/declaration/sitemap.ts';
import * as home from './home.tsx';
import type { Metadata } from './metadata.ts';
import bundle from './island/bundle.ts';
import * as two from './two.tsx';
import { checks, transforms } from './transform.tsx';

const layout = (body: ReactNode, metadata: Metadata, assets: BundleAssets): ReactNode => (
  <html lang="en">
    <head>
      <meta charSet="utf-8" />
      <title>{metadata.title}</title>
    </head>
    <body>
      <nav>
        <h2>Menu</h2>
        <a href="/two">Two</a>
      </nav>
      <main>{body}</main>
      {assets.scripts.map((src) => (
        <script key={src} type="module" src={src} />
      ))}
    </body>
  </html>
);

export default {
  pages: [
    { route: '/', ...home, bundle },
    { route: '/two', ...two },
  ],
  layout,
  siteUrls: ['https://site.example', 'https://test.site.example'],
  notFound: {
    src: import.meta,
    metadata: { title: 'Not found' },
    body: () => <a href="#top">to the top</a>,
  },
  transforms,
  checks,
} satisfies Sitemap<Metadata>;
