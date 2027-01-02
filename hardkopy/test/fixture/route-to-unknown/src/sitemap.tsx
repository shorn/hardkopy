/* Defect: the page's body asks routeTo for the route of a module no page
   claims — helper/thing.tsx exports its identity but is not in the pages
   list. internal/site/routes.ts refuses at prerender, naming the module. */
import type { ReactNode } from 'react';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';
import { routeTo } from '#hardkopy/build-library/route.ts';
import { src as helper } from './helper/thing.tsx';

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
    {
      route: '/',
      src: import.meta,
      metadata: { title: 'routeTo unknown' },
      body: () => <a href={routeTo(helper)}>nowhere</a>,
    },
  ],
  layout,
} satisfies Sitemap<Metadata>;
