/* Defect: the site pack is hand-written rather than built by
   pack(import.meta, …), so its identity is a url the build cannot turn into a
   file it can bundle. The literal satisfies Pack, so this is a valid program;
   internal/entries.ts is where the url stops being plausible. */
import type { ReactNode } from 'react';
import type { Pack } from '#hardkopy/declaration/pack.ts';
import type { PackAssets, Sitemap } from '#hardkopy/declaration/sitemap.ts';

interface Metadata {
  title: string;
}

const remotePack: Pack = { url: 'https://cdn.example.com/pack.js', islands: {} };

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
    { route: '/', src: import.meta, metadata: { title: 'Remote pack' }, body: () => <h1>remote</h1> },
  ],
  shell,
  pack: remotePack,
} satisfies Sitemap<Metadata>;
