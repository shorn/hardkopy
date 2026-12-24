/* One deliberate defect: a feed with no entries. Refused by
   internal/compose.ts — the feed's updated is its newest entry's, so an
   empty feed has nothing to say. */
import type { ReactNode } from 'react';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';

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
  pages: [{ route: '/', src: import.meta, metadata: { title: 'Empty feed' }, body: () => <h1>home</h1> }],
  shell,
  feeds: [{ path: '/feed/site.atom', title: 'Empty feed', author: 'Fixture Author', entries: [] }],
} satisfies Sitemap<Metadata>;
