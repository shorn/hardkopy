/* The one fixture with no defect in it, because a site cannot express this
   one: vite 8.0.16 writes a manifest row for every input, so a declared bundle
   is missing from the manifest only if Hardkopy and Vite disagree about
   how rows are keyed — which internal/compile-bundles.ts refuses. The test supplies
   that disagreement as data; this site is here to be built clean first. See
   contract.test.ts. */
import type { ReactNode } from 'react';
import type { BundleAssets, Sitemap } from '#hardkopy/declaration/sitemap.ts';
import siteBundle from './bundle.ts';

interface Metadata {
  title: string;
}

const layout = (body: ReactNode, metadata: Metadata, assets: BundleAssets): ReactNode => (
  <html lang="en">
    <head>
      <title>{metadata.title}</title>
      {assets.stylesheets.map((href) => (
        <link key={href} rel="stylesheet" href={href} />
      ))}
    </head>
    <body>{body}</body>
  </html>
);

export default {
  pages: [
    { route: '/', src: import.meta, metadata: { title: 'Manifest key' }, body: () => <h1>compiled</h1> },
  ],
  layout,
  bundle: siteBundle,
} satisfies Sitemap<Metadata>;
