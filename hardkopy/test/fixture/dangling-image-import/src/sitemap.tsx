/* One deliberate defect: the imported image exists nowhere — not beside the
   importer, not in a store. internal/source/published-kind.ts refuses it, naming ref
   and importer. */
import type { ReactNode } from 'react';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';
import absent from './absent.png';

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
  pages: [
    { route: '/', src: import.meta, metadata: { title: 'Dangling image' }, body: () => <img src={absent} alt="" /> },
  ],
  layout,
} satisfies Sitemap<Metadata>;
