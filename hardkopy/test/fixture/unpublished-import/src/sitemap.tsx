/* One deliberate defect, in every way that it happens: a page has the address of a file in
   src/, and nothing publishes the file there. Vite's dev server has each one at that
   address. */
import type { ReactNode } from 'react';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';
import dotUrl from './dot.png?url';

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
    <img src={dotUrl} alt="" />
    <img src={new URL('./photo.webp', import.meta.url).href} alt="" />
    <a href="/src/my%20notes.pdf">notes</a>
  </>
);

export default {
  pages: [{ route: '/', src: import.meta, metadata: {}, body: Home }],
  layout,
} satisfies Sitemap<object>;
