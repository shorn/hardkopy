/* One deliberate defect: the home page's typed href has the prefix, /docs, but
   names /tuning, and the declared page is nested at /guide/tuning. The test
   builds the site for https://site.example/docs. internal/link-audit.ts refuses
   at compose, and its hint has to have the prefix too. */
import type { ReactNode } from 'react';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';
import tuningBody, { src as tuningSrc } from './guide/tuning/index.tsx';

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
    { src: import.meta, metadata: { title: 'Home' }, body: () => <a href="/docs/tuning">tuning</a> },
    { src: tuningSrc, metadata: { title: 'Tuning' }, body: tuningBody },
  ],
  shell,
} satisfies Sitemap<Metadata>;
