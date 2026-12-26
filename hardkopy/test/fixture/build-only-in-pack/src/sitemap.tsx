/* One deliberate defect: the island asks for the address of a page, and a browser
   has no list of the pages to look it up in. The test puts other islands in the
   place of this one, which need something else that only the build has.
   internal/build-only-check.ts refuses them all. */
import type { ReactNode } from 'react';
import { reactIsland } from '#hardkopy/build-library/island.tsx';
import type { PackAssets, Sitemap } from '#hardkopy/declaration/sitemap.ts';
import * as about from './about/index.tsx';
import sitePack from './pack.ts';
import { Widget } from './Widget.tsx';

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

const WidgetIsland = reactIsland('Widget' satisfies keyof typeof sitePack.islands, Widget);

export default {
  pageRoot: new URL('.', import.meta.url).href,
  pages: [{ src: import.meta, metadata: { title: 'Home' }, body: () => <WidgetIsland /> }, about],
  shell,
  pack: sitePack,
} satisfies Sitemap<Metadata>;
