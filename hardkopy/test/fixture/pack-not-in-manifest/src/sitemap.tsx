/* The one fixture with no defect in it, because a site cannot express this
   one: vite 8.0.16 writes a manifest row for every input, so a declared pack
   is missing from the manifest only if Hardkopy and the bundler disagree about
   how rows are keyed — which internal/bundle.ts refuses. The test supplies
   that disagreement as data; this site is here to be built clean first. See
   contract.test.ts. */
import type { ReactNode } from 'react';
import type { PackAssets, Sitemap } from '#hardkopy/declaration/sitemap.ts';
import sitePack from './pack.ts';

interface Metadata {
  title: string;
}

const shell = (body: ReactNode, metadata: Metadata, assets: PackAssets): ReactNode => (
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
    { route: '/', src: import.meta, metadata: { title: 'Manifest key' }, body: () => <h1>bundled</h1> },
  ],
  shell,
  pack: sitePack,
} satisfies Sitemap<Metadata>;
