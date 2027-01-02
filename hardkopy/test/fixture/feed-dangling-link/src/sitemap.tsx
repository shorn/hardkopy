/* One deliberate defect: a feed entry links a route nobody declares — a dead
   link every subscriber would follow. internal/check/check-feed.ts refuses, naming
   feed, entry and the miss. */
import type { ReactNode } from 'react';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';

interface Metadata {
  title: string;
}

const layout = (body: ReactNode, metadata: Metadata): ReactNode => (
  <html lang="en">
    <head>
      <title>{metadata.title}</title>
    </head>
    <body>{body}</body>
  </html>
);

export default {
  pages: [{ route: '/', src: import.meta, metadata: { title: 'Home' }, body: () => <h1>home</h1> }],
  layout,
  siteUrls: ['https://f.example', 'https://example.com'],
  feeds: [
    {
      path: '/feed/site.atom',
      title: 'Dangling link',
      author: 'Fixture Author',
      entries: [{ title: 'Where?', link: '/nowhere', updated: '2026-01-01' }],
    },
  ],
} satisfies Sitemap<Metadata>;
