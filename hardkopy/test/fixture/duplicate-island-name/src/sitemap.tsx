/* Defect: the site pack and the page's pack both declare an island called
   Widget, so the page's lineage declares one name twice. Nothing emits a
   container — the collision is in the declarations, and that is where
   internal/islands-check.ts refuses it. */
import type { ReactNode } from 'react';
import type { PackAssets, Sitemap } from '#hardkopy/declaration/sitemap.ts';
import articlePack from './article/pack.ts';
import sitePack from './pack.ts';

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
  pages: [
    {
      route: '/', src: import.meta,
      metadata: { title: 'Duplicate island name' },
      body: () => <h1>two packs, one name</h1>,
      pack: articlePack,
    },
  ],
  shell,
  pack: sitePack,
} satisfies Sitemap<Metadata>;
