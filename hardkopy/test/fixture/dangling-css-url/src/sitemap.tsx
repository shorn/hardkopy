/* Defect: the pack's stylesheet references a font that does not exist
   (src/chrome.css). Everything else is an ordinary one-page site. */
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
    { route: '/', src: import.meta, metadata: { title: 'Dangling css url' }, body: () => <h1>styled</h1> },
  ],
  shell,
  pack: sitePack,
} satisfies Sitemap<Metadata>;
