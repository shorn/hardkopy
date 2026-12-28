/* A clean site with one retired URL: /old-place moved to /new-place. Compose
   emits the meta-refresh stub and keeps it out of sitemap.xml; the contract
   test pins the stub's exact bytes. */
import type { ReactNode } from 'react';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';
import newPlaceBody, { src as newPlaceSrc } from './new-place/index.tsx';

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
  pages: [
    {
      route: '/',
      src: import.meta,
      metadata: { title: 'Home' },
      body: () => <a href="/new-place">the new place</a>,
    },
    { route: '/new-place', src: newPlaceSrc, metadata: { title: 'New place' }, body: newPlaceBody },
  ],
  layout,
  siteUrls: ['https://redirect.example', 'https://site.example/docs'],
  redirects: [{ from: '/old-place', to: '/new-place' }],
} satisfies Sitemap<Metadata>;
