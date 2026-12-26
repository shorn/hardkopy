/* A site whose names need escaping in an address: a page's folder and route with
   an accent, folders with a space and a %, a heading with accents, an id that
   has escapes in it, a public/ file with a space, and pictures with a space and
   brackets in a stylesheet and on the home page. prose.md links to all the pages and the file. The home page's
   own links are the ones that TSX can write: the address as typed, and escaped,
   and the id as it is. */
import type { ReactNode } from 'react';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';
import * as cafe from './café/index.tsx';
import * as notes from './my notes/index.tsx';
import * as offer from './50%off now/index.tsx';
import hero from './hero (1).gif';
import sitePack from './pack.ts';
import Prose from './prose.md';

interface Metadata {
  title: string;
}

const shell = (body: ReactNode, metadata: Metadata): ReactNode => (
  <html lang="en">
    <head>
      <title>{metadata.title}</title>
    </head>
    <body>{body}</body>
  </html>
);

const Home = () => (
  <>
    <Prose />
    <a href="/café">typed</a>
    <a href="/caf%C3%A9">typed, escaped</a>
    <a href="/offer#d%C3%A9j%C3%A0-vu">id with escapes</a>
    <img srcSet={`${hero} 2x`} style={{ backgroundImage: `url(${hero})` }} alt="" />
  </>
);

export default {
  pageRoot: new URL('.', import.meta.url).href,
  pages: [{ src: import.meta, metadata: { title: 'Accented' }, body: Home }, cafe, notes, { route: '/offer', ...offer }],
  shell,
  pack: sitePack,
} satisfies Sitemap<Metadata>;
