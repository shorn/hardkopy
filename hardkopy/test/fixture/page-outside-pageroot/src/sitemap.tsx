/* One deliberate defect: stray/ sits outside pageRoot (src/section/) and
   declares no route, so there is nothing to derive one from.
   internal/routes.ts refuses — the alternative would derive a '..'-prefixed
   route and write outside the artifact dir. */
import type { ReactNode } from 'react';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';
import sectionBody, { src as sectionSrc } from './section/index.tsx';
import strayBody, { src as straySrc } from './stray/index.tsx';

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
  pageRoot: new URL('./section/', import.meta.url).href,
  pages: [
    { src: sectionSrc, metadata: { title: 'Section' }, body: sectionBody },
    { src: straySrc, metadata: { title: 'Stray' }, body: strayBody },
  ],
  shell,
} satisfies Sitemap<Metadata>;
