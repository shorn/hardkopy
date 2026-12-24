/* Defect: two pages declare the same route — the inline home page and
   other/'s page both claim /collide. internal/routes.ts refuses the build,
   naming both directories. */
import type { ReactNode } from 'react';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';
import otherBody, { src as otherSrc } from './other/index.tsx';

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
  pages: [
    { route: '/collide', src: import.meta, metadata: { title: 'First' }, body: () => <h1>first</h1> },
    { route: '/collide', src: otherSrc, metadata: { title: 'Second' }, body: otherBody },
  ],
  shell,
} satisfies Sitemap<Metadata>;
