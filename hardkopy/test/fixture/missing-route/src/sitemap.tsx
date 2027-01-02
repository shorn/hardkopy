/* Defect: the page has no route. That's a type error, but a build doesn't run tsc,
   so internal/site/routes.ts refuses it too, naming the page's file. */
import type { ReactNode } from 'react';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';
import thingBody, { src as thingSrc } from './thing/index.tsx';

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
  pages: [{ src: thingSrc, metadata: { title: 'Thing' }, body: thingBody }],
  layout,
} satisfies Sitemap<Metadata>;
