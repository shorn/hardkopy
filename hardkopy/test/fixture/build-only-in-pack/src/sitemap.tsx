/* One deliberate defect: the island's component imports a page's title. The page
   has markdown, so the pack takes Hardkopy's markdown code to the browser, where
   it can't run. internal/build-only-check.ts refuses it. */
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
