/* One deliberate defect, in two places: a link to a page that doesn't exist.
   internal/check/check-address.ts refuses at compose, and lists both. */
import type { ReactNode } from 'react';
import { islandStarter, pageScriptStart } from '#hardkopy/browser/island-starter.ts';
import { FunctionRenderedIsland } from '#hardkopy/build-library/function-rendered-island.tsx';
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
    <FunctionRenderedIsland
      startedBy={islandStarter}
      on={pageScriptStart}
      renderInBuild={() => '<a href="/in-island">island</a>'}
      runInBrowser={seal}
    />
    <PageScript src={islandStarter} />
  </>
);

export default {
  pages: [{ route: '/', src: import.meta, metadata: { title: 'Home' }, body: Home }],
  layout,
} satisfies Sitemap<Metadata>;
