/* One deliberate defect: the page links its own "#absent" and declares no
   such id. internal/link-audit.ts checks same-page fragments against the
   page's own ids. */
import type { ReactNode } from 'react';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';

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
      metadata: { title: 'Same page anchor' },
      body: () => <a href="#absent">nowhere on this page</a>,
    },
  ],
  shell,
} satisfies Sitemap<Metadata>;
