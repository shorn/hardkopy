/* One deliberate defect: the page directory is named "bad name", and with no
   declared route the name would become the URL segment — whitespace and all.
   internal/routes.ts shape-checks derived routes exactly as declared ones. */
import type { ReactNode } from 'react';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';
import badBody, { src as badSrc } from './bad name/index.tsx';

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
  pages: [{ src: badSrc, metadata: { title: 'Bad name' }, body: badBody }],
  shell,
} satisfies Sitemap<Metadata>;
