/* Two frameworks and one site — the fixture for design/goal.md's "choices co-exist". The
   layout has an island without a framework, so every page loads that one's script. /react
   and /preact each have a counter in a different framework. */
import type { ReactNode } from 'react';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';
import { islandStarter, pageScriptStart } from '#hardkopy/browser/island-starter.ts';
import { Island } from '#hardkopy/build-library/island.tsx';
import { PageScript } from '#hardkopy/build-library/page-script.tsx';
import { toggleChrome } from './island/toggle-chrome.ts';
import reactBody, { src as reactSrc } from './react/index.tsx';
import preactBody, { src as preactSrc } from './preact/index.tsx';

interface Metadata {
  title: string;
}

const layout = (body: ReactNode, metadata: Metadata): ReactNode => (
  <html lang="en">
    <head>
      <meta charSet="utf-8" />
      <title>{metadata.title}</title>
    </head>
    <body>
      <header>
        <Island startedBy={islandStarter} on={pageScriptStart} runInBrowser={toggleChrome}>
          <button type="button">chrome</button>
        </Island>
      </header>
      <main>{body}</main>
      <PageScript src={islandStarter} />
    </body>
  </html>
);

export default {
  pages: [
    { route: '/react', src: reactSrc, metadata: { title: 'React' }, body: reactBody },
    { route: '/preact', src: preactSrc, metadata: { title: 'Preact' }, body: preactBody },
  ],
  layout,
} satisfies Sitemap<Metadata>;
