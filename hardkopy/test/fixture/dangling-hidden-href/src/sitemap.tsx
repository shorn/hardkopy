/* One deliberate defect, in two places: a link to a page that doesn't exist.
   internal/check-address.ts refuses at compose, and lists both. */
import type { ReactNode } from 'react';
import { Island } from '#hardkopy/build-library/island.tsx';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';
import siteBundle from './bundle.ts';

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

const Home = () => (
  <>
    <noscript>
      <a href="/in-noscript">noscript</a>
    </noscript>
    <Island
      name={'Sealed' satisfies keyof typeof siteBundle.islands}
      html={'<a href="/in-island">island</a>'}
    />
  </>
);

export default {
  pages: [{ route: '/', src: import.meta, metadata: { title: 'Home' }, body: Home, bundle: siteBundle }],
  layout,
} satisfies Sitemap<Metadata>;
