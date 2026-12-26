/* One deliberate defect: routeTo is called at the top of the file, before there
   are any routes. internal/routes.ts refuses it. */
import type { ReactNode } from 'react';
import { routeTo } from '#hardkopy/build-library/route.ts';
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

const home = routeTo(import.meta);

export default {
  pages: [
    {
      route: '/',
      src: import.meta,
      metadata: { title: 'routeTo outside a render' },
      body: () => <a href={home}>home</a>,
    },
  ],
  shell,
} satisfies Sitemap<Metadata>;
