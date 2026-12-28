/* Defect: the site bundle and the page's bundle both declare an island called
   Widget, so the page has one name twice. Nothing emits a
   container — the collision is in the declarations, and that is where
   internal/check-island.ts refuses it. */
import type { ReactNode } from 'react';
import type { BundleAssets, Sitemap } from '#hardkopy/declaration/sitemap.ts';
import articleBundle from './article/bundle.ts';
import siteBundle from './bundle.ts';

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
  pages: [
    {
      route: '/', src: import.meta,
      metadata: { title: 'Duplicate island name' },
      body: () => <h1>two bundles, one name</h1>,
      bundle: articleBundle,
    },
  ],
  layout,
  bundle: siteBundle,
} satisfies Sitemap<Metadata>;
