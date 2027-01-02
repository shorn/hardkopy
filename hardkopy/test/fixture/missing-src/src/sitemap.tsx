/* One deliberate defect: the page row carries no src — the identity every
   page module exports. The literal would fail tsc in a checked program;
   internal/site/routes.ts is what refuses it at runtime, naming the fix. */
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

const sitemap = {
  pages: [{ route: '/', metadata: { title: 'No src' }, body: () => <h1>home</h1> }],
  layout,
};

export default sitemap as unknown as Sitemap<Metadata>;
