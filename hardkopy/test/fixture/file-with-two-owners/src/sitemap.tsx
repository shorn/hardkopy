/* One deliberate defect, four times: public/ has a file where the build puts one
   of its own, for the home page, the feed and sitemap.xml, and where it needs a
   folder, for the page /blog/first. The test passes a canonicalBase, which asks
   for sitemap.xml. internal/compose.ts refuses. */
import type { ReactNode } from 'react';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';
import * as first from './blog/index.tsx';

interface Metadata {
  title: string;
}

const shell = (body: ReactNode, metadata: Metadata): ReactNode => (
  <html lang="en">
    <head>
      <title>{metadata.title}</title>
    </head>
    <body>{body}</body>
  </html>
);

export default {
  pages: [
    {
      route: '/',
      src: import.meta,
      metadata: { title: 'File with two owners' },
      body: () => <h1>the page</h1>,
    },
    { route: '/blog/first', ...first },
  ],
  shell,
  feeds: [
    {
      path: '/news.atom',
      title: 'News',
      author: 'Fixture Author',
      entries: [{ title: 'One', link: '/', updated: '2026-01-01' }],
    },
  ],
} satisfies Sitemap<Metadata>;
