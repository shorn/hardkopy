/* A site whose one page is authored in write mode (design/goal.md): its prose
   lives in a .md file and an inline md`` template, both rendering through
   src/md-vocabulary.tsx. No bundle anywhere — prose ships no JavaScript. Its code gets
   colours from a transform. */
import type { ReactNode } from 'react';
import rehypeShiki from '@shikijs/rehype';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';
import { rehypePlugin } from '#hardkopy/declaration/transform.tsx';
import Article from './article.tsx';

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

export default {
  pages: [
    { route: '/', src: import.meta, metadata: { title: 'Prose' }, body: Article },
  ],
  layout,
  transforms: [rehypePlugin(rehypeShiki, { theme: 'github-light', langs: ['ts'] })],
} satisfies Sitemap<Metadata>;
