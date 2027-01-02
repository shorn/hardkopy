/* Defect: the page has an island, and not the script that starts it. The island would be
   there in a browser and never do anything. internal/check/check-island.ts is what makes it
   fatal at build. */
import type { ReactNode } from 'react';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';
import { haunt } from './haunt.ts';
import { islandStarter, pageScriptStart } from '#hardkopy/browser/island-starter.ts';
import { Island } from '#hardkopy/build-library/island.tsx';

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
      route: '/', src: import.meta,
      metadata: { title: 'Island without a starter' },
      body: () => (
        <Island startedBy={islandStarter} on={pageScriptStart} runInBrowser={haunt}>
          nothing starts this
        </Island>
      ),
    },
  ],
  layout,
} satisfies Sitemap<Metadata>;
