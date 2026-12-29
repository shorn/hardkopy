/* One deliberate defect, in two places: a link to a page that doesn't exist.
   internal/check-address.ts refuses at compose, and lists both. */
import type { ReactNode } from 'react';
import { islandStarter, pageScriptStart } from '#hardkopy/browser/island-starter.ts';
import { Island } from '#hardkopy/build-library/island.tsx';
import { PageScript } from '#hardkopy/build-library/page-script.tsx';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';
import { seal } from './seal.ts';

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

const Home = () => (
  <>
    <noscript>
      <a href="/in-noscript">noscript</a>
    </noscript>
    <Island
      startedBy={islandStarter}
      on={pageScriptStart}
      runInBrowser={seal}
      html={'<a href="/in-island">island</a>'}
    />
    <PageScript src={islandStarter} />
  </>
);

export default {
  pages: [{ route: '/', src: import.meta, metadata: { title: 'Home' }, body: Home }],
  layout,
} satisfies Sitemap<Metadata>;
