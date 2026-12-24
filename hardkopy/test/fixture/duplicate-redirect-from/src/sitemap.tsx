/* One deliberate defect: the same retired URL is declared twice.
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
  pages: [{ route: '/', src: import.meta, metadata: { title: 'Home' }, body: () => <h1>home</h1> }],
  shell,
  redirects: [
    { from: '/old', to: '/' },
    { from: '/old', to: '/' },
  ],
} satisfies Sitemap<Metadata>;
