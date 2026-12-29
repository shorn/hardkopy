/* A page with SVGs from everywhere that an image can come from: TSX, markdown
   and a script. big.svg is over vite's assetsInlineLimit (4096 bytes, vite
   8.0.16), so it's a file, and dot.svg is under it. other/big.svg has the same
   contents as big.svg, so both are one file on the site. */
import type { ReactNode } from 'react';
import { islandStarter, pageScriptStart } from '#hardkopy/browser/island-starter.ts';
import { Island } from '#hardkopy/build-library/island.tsx';
import { PageScript } from '#hardkopy/build-library/page-script.tsx';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';
import big from './big.svg';
import dot, { url as dotUrl } from './dot.svg';
import otherBig from './other/big.svg';
import { addImages } from './add-images.ts';
import Prose from './prose.md';

interface Metadata {
  title: string;
}

const layout = (body: ReactNode, metadata: Metadata): ReactNode => (
  <html lang="en">
    <head>
      <title>{metadata.title}</title>
    </head>
    <body>{body}</body>
  </html>
);

const Home = () => (
  <>
    <img alt="big" src={big} />
    <img alt="other big" src={otherBig} />
    <img alt="dot" src={dot} />
    <img alt="dot url" src={dotUrl} />
    <Prose />
    <Island startedBy={islandStarter} on={pageScriptStart} runInBrowser={addImages} />
    <PageScript src={islandStarter} />
  </>
);

export default {
  pages: [{ route: '/', src: import.meta, metadata: { title: 'SVG' }, body: Home }],
  layout,
} satisfies Sitemap<Metadata>;
