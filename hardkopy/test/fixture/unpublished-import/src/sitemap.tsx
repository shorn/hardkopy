/* One deliberate defect, in every way that it happens: a file that a page imports
   and that Hardkopy doesn't publish. Vite's dev server has each one at the address
   that the import gives. */
import type { ReactNode } from 'react';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';
import dotUrl from './dot.png?url';
import notes from './my notes.pdf';
import photo from './photo.webp';

const layout = (body: ReactNode): ReactNode => (
  <html lang="en">
    <head>
      <title>unpublished</title>
    </head>
    <body>{body}</body>
  </html>
);

const Home = () => (
  <>
    <img src={photo} alt="" />
    <img src={dotUrl} alt="" />
    <img src={new URL('./photo.webp', import.meta.url).href} alt="" />
    <a href={notes}>notes</a>
  </>
);

export default {
  pages: [{ route: '/', src: import.meta, metadata: {}, body: Home }],
  layout,
} satisfies Sitemap<object>;
