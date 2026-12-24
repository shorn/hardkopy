/* A clean site whose URLs cover how a URL maps to a file in the output:
   - / is index.html
   - /guide has a page beneath it, /guide/part, so guide.html sits beside
     guide/
   - /version-1.26 carries a dot, which is part of the page's name and not a
     file extension
   - the notFound page is 404.html, and answers every URL the site lacks

   Every route derives from its dir under pageRoot. */
import type { ReactNode } from 'react';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';
import guideBody, { src as guideSrc } from './guide/index.tsx';
import partBody, { src as partSrc } from './guide/part/index.tsx';
import versionBody, { src as versionSrc } from './version-1.26/index.tsx';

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

export default {
  pageRoot: new URL('.', import.meta.url).href,
  pages: [
    { src: import.meta, metadata: { title: 'Home' }, body: () => <h1>urls home</h1> },
    { src: guideSrc, metadata: { title: 'Guide' }, body: guideBody },
    { src: partSrc, metadata: { title: 'Part' }, body: partBody },
    { src: versionSrc, metadata: { title: 'Version 1.26' }, body: versionBody },
  ],
  shell,
  notFound: {
    metadata: { title: 'Not found' },
    body: () => <h1>urls not found</h1>,
  },
} satisfies Sitemap<Metadata>;
