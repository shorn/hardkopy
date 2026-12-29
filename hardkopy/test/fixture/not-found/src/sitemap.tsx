/* A clean site declaring the unknown-route page, with an island of its own. The build
   emits it as 404.html, outside sitemap.xml and with no address, and dev serves
   it for unknown paths at 404. Its island's script is the only one, and no route loads
   it. */
import type { ReactNode } from 'react';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';
import { islandStarter, pageScriptStart } from '#hardkopy/browser/island-starter.ts';
import { Island } from '#hardkopy/build-library/island.tsx';
import { PageScript } from '#hardkopy/build-library/page-script.tsx';
import { findMissing } from './island/find-missing.ts';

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
  pages: [{ route: '/', src: import.meta, metadata: { title: 'Home' }, body: () => <h1>home</h1> }],
  layout,
  siteUrls: ['https://nf.example'],
  notFound: {
    src: import.meta,
    metadata: { title: 'Not found' },
    body: () => (
      <>
        <h1>404 fixture page</h1>
        <Island startedBy={islandStarter} on={pageScriptStart} runInBrowser={findMissing}>
          <button type="button">go home</button>
        </Island>
        <PageScript src={islandStarter} />
      </>
    ),
  },
} satisfies Sitemap<Metadata>;
