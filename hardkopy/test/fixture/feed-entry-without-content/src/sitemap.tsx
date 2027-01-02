/* One deliberate defect: an entry with an id but neither link nor content —
   RFC 4287 requires content or an alternate link. Refused by
   internal/site/document.ts. */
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
  pages: [{ route: '/', src: import.meta, metadata: { title: 'No content' }, body: () => <h1>home</h1> }],
  layout,
  siteUrls: ['https://feed.example', 'https://example.com'],
  feeds: [
    {
      path: '/feed/site.atom',
      title: 'No content',
      author: 'Fixture Author',
      entries: [{ title: 'About what?', id: 'urn:fixture:empty-1', updated: '2026-01-01' }],
    },
  ],
} satisfies Sitemap<Metadata>;
