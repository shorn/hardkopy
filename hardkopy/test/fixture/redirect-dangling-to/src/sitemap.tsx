/* Defect: the redirect's target is not a declared route. internal/site/routes.ts
   refuses the build — a redirect that lands on a 404 is worse than none. */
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

export default {
  pages: [{ route: '/', src: import.meta, metadata: { title: 'Home' }, body: () => <h1>home</h1> }],
  layout,
  redirects: [{ from: '/old', to: '/nowhere' }],
} satisfies Sitemap<Metadata>;
