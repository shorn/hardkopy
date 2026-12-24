/* A site whose one page is authored in write mode (design/goal.md): its prose
   lives in a .md file and an inline md`` template, both rendering through
   src/md-vocabulary.tsx. No pack anywhere — prose ships no JavaScript. */
import type { ReactNode } from 'react';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';
import Article from './article.tsx';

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
  pages: [
    { route: '/', src: import.meta, metadata: { title: 'Prose' }, body: Article },
  ],
  shell,
} satisfies Sitemap<Metadata>;
