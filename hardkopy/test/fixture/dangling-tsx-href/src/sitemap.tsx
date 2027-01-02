/* One deliberate defect: the home page's raw string href names /tuning, but
   the declared page is nested at /guide/advanced/tuning. internal/check/check-address.ts refuses at compose with the leaf-first hint —
   the right leaf at the wrong level is the dominant miss once a site nests. */
import type { ReactNode } from 'react';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';
import tuningBody, { src as tuningSrc } from './guide/advanced/tuning/index.tsx';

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
    { route: '/', src: import.meta, metadata: { title: 'Home' }, body: () => <a href="/tuning">tuning</a> },
    { route: '/guide/advanced/tuning', src: tuningSrc, metadata: { title: 'Tuning' }, body: tuningBody },
  ],
  layout,
} satisfies Sitemap<Metadata>;
