/* Defect: the page emits an island container called Ghost and the site
   declares no pack at all, so nothing will ever activate it. The container
   would render and sit inert in a browser; internal/islands-check.ts is what
   makes it fatal at build. */
import type { ReactNode } from 'react';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';
import { Island } from '#hardkopy/build-library/island.tsx';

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
    {
      route: '/', src: import.meta,
      metadata: { title: 'Uncovered island container' },
      body: () => <Island name="Ghost">nobody activates this</Island>,
    },
  ],
  shell,
} satisfies Sitemap<Metadata>;
