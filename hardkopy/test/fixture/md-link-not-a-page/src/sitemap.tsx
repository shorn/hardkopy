/* One deliberate defect: src/prose.md links ./notes.md, which exists as a
   file but is no page's source — a route link names a page. internal/routes.ts
   refuses while the page renders, naming ref, file and the dir's page. */
import type { ReactNode } from 'react';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';
import prose from './prose.md';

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
  pages: [{ route: '/', src: import.meta, metadata: { title: 'Not a page' }, body: prose }],
  shell,
} satisfies Sitemap<Metadata>;
