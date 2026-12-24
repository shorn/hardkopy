/* A clean site declaring the unknown-route page, with its own pack. Compose
   emits it as 404.html, outside sitemap.xml and the route table; dev serves
   it for unknown paths at 404; and its pack bundles, ships and is
   islands-checked exactly as a page's — the lineage slot no route serves. */
import type { ReactNode } from 'react';
import type { PackAssets, Sitemap } from '#hardkopy/declaration/sitemap.ts';
import { Island } from '#hardkopy/build-library/island.tsx';
import notFoundPack from './island/pack.ts';

interface Metadata {
  title: string;
}

const shell = (body: ReactNode, metadata: Metadata, assets: PackAssets): ReactNode => (
  <html lang="en">
    <head>
      <title>{metadata.title}</title>
    </head>
    <body>
      {body}
      {assets.scripts.map((src) => (
        <script key={src} type="module" src={src} />
      ))}
    </body>
  </html>
);

export default {
  pages: [{ route: '/', src: import.meta, metadata: { title: 'Home' }, body: () => <h1>home</h1> }],
  shell,
  notFound: {
    metadata: { title: 'Not found' },
    body: () => (
      <>
        <h1>404 fixture page</h1>
        <Island name={'Missing' satisfies keyof typeof notFoundPack.islands}>
          <button type="button">go home</button>
        </Island>
      </>
    ),
    pack: notFoundPack,
  },
} satisfies Sitemap<Metadata>;
