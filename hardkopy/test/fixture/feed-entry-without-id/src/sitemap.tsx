/* One deliberate defect: a linkless entry with no id of its own. The id
   defaults to the resolved link, so without either there is no identity —
   refused by internal/compose.ts. The content is present, keeping this one
   defect. */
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
  pages: [{ route: '/', src: import.meta, metadata: { title: 'No id' }, body: () => <h1>home</h1> }],
  shell,
  feeds: [
    {
      path: '/feed/site.atom',
      title: 'No id',
      author: 'Fixture Author',
      entries: [{ title: 'Who am I?', updated: '2026-01-01', content: 'An unidentified update.' }],
    },
  ],
} satisfies Sitemap<Metadata>;
