/* One deliberate defect: a redirect from an address as a browser shows it. The file
   for it would have the escapes in its name, and no address leads to that.
   internal/routes.ts refuses. */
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
  pages: [{ route: '/', src: import.meta, metadata: { title: 'Escaped route' }, body: () => null }],
  shell,
  redirects: [{ from: '/caf%C3%A9', to: '/' }],
} satisfies Sitemap<Metadata>;
