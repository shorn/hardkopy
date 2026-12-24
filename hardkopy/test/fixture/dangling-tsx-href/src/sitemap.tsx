/* One deliberate defect: the home page's raw string href names /tuning, but
   the declared page is nested at /guide/advanced/tuning (derived from its
   dir). internal/link-audit.ts refuses at compose with the leaf-first hint —
   the right leaf at the wrong level is the dominant miss once a site nests. */
import type { ReactNode } from 'react';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';
import tuningBody, { src as tuningSrc } from './guide/advanced/tuning/index.tsx';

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
  pageRoot: new URL('.', import.meta.url).href,
  pages: [
    { src: import.meta, metadata: { title: 'Home' }, body: () => <a href="/tuning">tuning</a> },
    { src: tuningSrc, metadata: { title: 'Tuning' }, body: tuningBody },
  ],
  shell,
} satisfies Sitemap<Metadata>;
