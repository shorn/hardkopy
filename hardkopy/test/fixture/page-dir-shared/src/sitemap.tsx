/* Defect: two pages claim the sitemap module's own directory — both rows
   carry this module's import.meta. A directory is one page's identity, so
   internal/routes.ts refuses the build. */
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
    { route: '/', src: import.meta, metadata: { title: 'Home' }, body: () => <h1>home</h1> },
    { route: '/other', src: import.meta, metadata: { title: 'Other' }, body: () => <h1>other</h1> },
  ],
  shell,
} satisfies Sitemap<Metadata>;
