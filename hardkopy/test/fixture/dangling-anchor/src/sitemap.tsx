/* One deliberate defect: the home page links /section#absent, and the section
   page has no id "absent". internal/link-audit.ts refuses at compose — the
   only point where every page's ids exist to check against. */
import type { ReactNode } from 'react';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';
import sectionBody, { src as sectionSrc } from './section/index.tsx';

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
    {
      route: '/',
      src: import.meta,
      metadata: { title: 'Home' },
      body: () => <a href="/section#absent">deep link</a>,
    },
    { route: '/section', src: sectionSrc, metadata: { title: 'Section' }, body: sectionBody },
  ],
  shell,
} satisfies Sitemap<Metadata>;
