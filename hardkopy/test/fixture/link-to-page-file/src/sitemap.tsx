/* One deliberate defect: the home page's raw string href names /other.html,
   the file the page at /other is emitted as. A page's file name is not one of
   the site's URLs, so internal/link-audit.ts refuses at compose and names the
   page's URL. */
import type { ReactNode } from 'react';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';
import otherBody, { src as otherSrc } from './other/index.tsx';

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
  pageRoot: new URL('.', import.meta.url).href,
  pages: [
    { src: import.meta, metadata: { title: 'Home' }, body: () => <a href="/other.html">other</a> },
    { src: otherSrc, metadata: { title: 'Other' }, body: otherBody },
  ],
  shell,
} satisfies Sitemap<Metadata>;
