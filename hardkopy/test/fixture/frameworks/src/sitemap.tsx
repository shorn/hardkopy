/* Three packs, two frameworks, one site — the fixture for design/goal.md's
   "choices co-exist". The shell carries a vanilla chrome island so every
   page's lineage is the site pack plus its own; /react and /preact each
   declare a counter in a different framework, each page a directory whose
   name is its derived route. */
import type { ReactNode } from 'react';
import type { PackAssets, Sitemap } from '#hardkopy/declaration/sitemap.ts';
import { Island } from '#hardkopy/build-library/island.tsx';
import sitePack from './pack.ts';
import reactBody, { src as reactSrc } from './react/index.tsx';
import reactPack from './react/pack.ts';
import preactBody, { src as preactSrc } from './preact/index.tsx';
import preactPack from './preact/pack.ts';

interface Metadata {
  title: string;
}

const shell = (body: ReactNode, metadata: Metadata, assets: PackAssets): ReactNode => (
  <html lang="en">
    <head>
      <meta charSet="utf-8" />
      <title>{metadata.title}</title>
      {assets.stylesheets.map((href) => (
        <link key={href} rel="stylesheet" href={href} />
      ))}
    </head>
    <body>
      <header>
        <Island name={'Chrome' satisfies keyof typeof sitePack.islands}>
          <button type="button">chrome</button>
        </Island>
      </header>
      <main>{body}</main>
      {assets.scripts.map((src) => (
        <script key={src} type="module" src={src} />
      ))}
    </body>
  </html>
);

export default {
  pageRoot: new URL('.', import.meta.url).href,
  pages: [
    { src: reactSrc, metadata: { title: 'React' }, body: reactBody, pack: reactPack },
    { src: preactSrc, metadata: { title: 'Preact' }, body: preactBody, pack: preactPack },
  ],
  shell,
  pack: sitePack,
} satisfies Sitemap<Metadata>;
