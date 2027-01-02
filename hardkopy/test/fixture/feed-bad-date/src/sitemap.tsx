/* One deliberate defect: an entry date that is neither YYYY-MM-DD nor
   RFC 3339. Refused by internal/site/document.ts, naming feed, entry and field. */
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
  pages: [{ route: '/', src: import.meta, metadata: { title: 'Bad date' }, body: () => <h1>home</h1> }],
  layout,
  siteUrls: ['https://feed.example', 'https://refused.example', 'https://example.com'],
  feeds: [
    {
      path: '/feed/site.atom',
      title: 'Bad date',
      author: 'Fixture Author',
      entries: [{ title: 'When?', link: '/', updated: 'March 1st' }],
    },
  ],
} satisfies Sitemap<Metadata>;
