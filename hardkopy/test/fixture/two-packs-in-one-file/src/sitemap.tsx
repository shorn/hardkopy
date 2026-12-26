/* One deliberate defect: the page's pack is a second one in the site pack's
   file. The browser starts a file's default export, so the page's island would
   never start, and the page would have the styles of both. internal/host.ts
   refuses it. */
import type { ReactNode } from 'react';
import type { PackAssets, Sitemap } from '#hardkopy/declaration/sitemap.ts';
import sitePack, { pagePack } from './pack.ts';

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
      route: '/',
      src: import.meta,
      metadata: { title: 'Two packs in one file' },
      body: () => <h1>two packs, one file</h1>,
      pack: pagePack,
    },
  ],
  shell,
  pack: sitePack,
} satisfies Sitemap<Metadata>;
