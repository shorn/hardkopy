/* One deliberate defect: src/prose.md carries a rooted route link to a route
   nobody declares. internal/routes.ts refuses while the page renders — the
   committed v1 md-route-link contract, built. */
import type { ReactNode } from 'react';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';
import prose from './prose.md';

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
  pages: [{ route: '/', src: import.meta, metadata: { title: 'Dangling route' }, body: prose }],
  shell,
} satisfies Sitemap<Metadata>;
