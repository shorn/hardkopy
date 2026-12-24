/* Defect: the page declares no route and the sitemap declares no pageRoot,
   so there is nothing to derive a route from. internal/routes.ts refuses
   the build, naming the page's directory. */
import type { ReactNode } from 'react';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';
import thingBody, { src as thingSrc } from './thing/index.tsx';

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
  pages: [{ src: thingSrc, metadata: { title: 'Thing' }, body: thingBody }],
  shell,
} satisfies Sitemap<Metadata>;
