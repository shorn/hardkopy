/* A clean site declaring the unknown-route page, with its own bundle. The build
   emits it as 404.html, outside sitemap.xml and with no address; dev serves
   it for unknown paths at 404; and its bundle compiles, ships and is
   islands-checked exactly as a page's — the only bundle that no route loads. */
import type { ReactNode } from 'react';
import type { BundleAssets, Sitemap } from '#hardkopy/declaration/sitemap.ts';
import { Island } from '#hardkopy/build-library/island.tsx';
import notFoundBundle from './island/bundle.ts';

interface Metadata {
  title: string;
}

const layout = (body: ReactNode, metadata: Metadata, assets: BundleAssets): ReactNode => (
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
  layout,
  siteUrls: ['https://nf.example'],
  notFound: {
    src: import.meta,
    metadata: { title: 'Not found' },
    body: () => (
      <>
        <h1>404 fixture page</h1>
        <Island name={'Missing' satisfies keyof typeof notFoundBundle.islands}>
          <button type="button">go home</button>
        </Island>
      </>
    ),
    bundle: notFoundBundle,
  },
} satisfies Sitemap<Metadata>;
