/* A site whose names need escaping in an address: a page's folder and route with
   an accent, a folder with a space, a heading with accents, and a public/ file
   with a space. prose.md links to all of them. The home page's own two links
   are the ones that TSX can write: the address as typed, and escaped. */
import type { ReactNode } from 'react';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';
import * as cafe from './café/index.tsx';
import * as notes from './my notes/index.tsx';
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
  </>
);

export default {
  pageRoot: new URL('.', import.meta.url).href,
  pages: [{ src: import.meta, metadata: { title: 'Accented' }, body: Home }, cafe, notes],
  shell,
} satisfies Sitemap<Metadata>;
