/* One deliberate defect: the page links /old-name, which is a declared
   redirect, not a route. internal/link-audit.ts refuses — redirects serve
   stale inbound URLs; the site's own links point at real routes. */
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
      metadata: { title: 'Link to redirect' },
      body: () => <a href="/old-name">the old name</a>,
    },
  ],
  shell,
  redirects: [{ from: '/old-name', to: '/' }],
} satisfies Sitemap<Metadata>;
