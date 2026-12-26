/* Headings from markdown, and links to them: two .md files and a template on one
   page, with the same heading in both files, and a second page that links to
   the first one's. */
import type { ReactNode } from 'react';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';
import First from './first.md';
import { md } from './md-vocabulary.tsx';
import * as other from './other/index.tsx';
import Second from './second.md';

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

const version = '2.0';

const Home = () => (
  <>
    <First />
    <Second />
    {md`## Version ${version} notes`}
  </>
);

export default {
  pageRoot: new URL('.', import.meta.url).href,
  pages: [{ src: import.meta, metadata: { title: 'Headings' }, body: Home }, other],
  shell,
} satisfies Sitemap<Metadata>;
