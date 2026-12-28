/* Defect: the bundle's stylesheet references a font that does not exist
   (src/chrome.css). Everything else is an ordinary one-page site. */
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
    { route: '/', src: import.meta, metadata: { title: 'Dangling css url' }, body: () => <h1>styled</h1> },
  ],
  layout,
  bundle: siteBundle,
} satisfies Sitemap<Metadata>;
