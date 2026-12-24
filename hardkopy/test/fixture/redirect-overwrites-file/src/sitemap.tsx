/* One deliberate defect: the redirect stub file collides with a public/ file
   the artifact already serves — public/old.html vs the stub for /old.
   internal/compose.ts refuses rather than silently replacing either. */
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
  redirects: [{ from: '/old', to: '/' }],
} satisfies Sitemap<Metadata>;
