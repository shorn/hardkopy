/* A clean site for the tests of where an error says that a mistake is. Each test puts one
   mistake in a copy, with a text of its own, and the line that has the text is the answer.
   So nothing here depends on a line number.

   The mistakes go in at each `put here` comment. */
import type { ReactNode } from 'react';
import type { BundleAssets, Sitemap } from '#hardkopy/declaration/sitemap.ts';
import siteBundle from './bundle.ts';
import { Home, src as homeSrc } from './home.tsx';
import { Other, src as otherSrc } from './other.tsx';

interface Metadata {
  title: string;
}

const layout = (body: ReactNode, metadata: Metadata, assets: BundleAssets): ReactNode => (
  <html lang="en">
    <head>
      <title>{metadata.title}</title>
      {assets.stylesheets.map((href) => (
        <link key={href} rel="stylesheet" href={href} />
      ))}
    </head>
    <body>
      {/* put here */}
      <main>{body}</main>
    </body>
  </html>
);

export default {
  pages: [
    { route: '/', src: homeSrc, metadata: { title: 'Home' }, body: Home },
    { route: '/other', src: otherSrc, metadata: { title: 'Other' }, body: Other },
  ],
  layout,
  bundle: siteBundle,
  siteUrls: ['https://site.example'],
} satisfies Sitemap<Metadata>;
