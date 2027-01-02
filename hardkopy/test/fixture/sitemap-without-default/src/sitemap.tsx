/* Defect: the site declaration is a named export, so this module has no
   default for the host to load. The value itself is a perfectly good Sitemap —
   which is why tsc sees nothing wrong, and why internal/build/host.ts has to say so
   at load time. */
import type { ReactNode } from 'react';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';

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

export const sitemap = {
  pages: [
    { route: '/', src: import.meta, metadata: { title: 'Named export' }, body: () => <h1>named</h1> },
  ],
  layout,
} satisfies Sitemap<Metadata>;
