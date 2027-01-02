/* One deliberate defect, in every place that it can be. Each URL on this page
   starts with `/`, and none has a prefix. That is right for a site at the root of
   its domain, and the test builds this one for https://site.example/docs.
   internal/check/check-address.ts refuses at compose, and lists them all. */
import type { ReactNode } from 'react';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';

interface Metadata {
  title: string;
}

const layout = (body: ReactNode, metadata: Metadata): ReactNode => (
  <html lang="en">
    <head>
      <title>{metadata.title}</title>
      <link rel="icon" href="/icon.svg" />
    </head>
    <body>{body}</body>
  </html>
);

const Home = () => (
  <>
    <img src="/photo.png" srcSet="/photo-large.png 2x" alt="" />
    <video poster="/poster.png" />
    <div style={{ backgroundImage: "url('/paper.png')" }} />
  </>
);

export default {
  pages: [{ route: '/', src: import.meta, metadata: { title: 'Unprefixed' }, body: Home }],
  layout,
  siteUrls: ['https://site.example/docs', 'https://example.com/docs'],
} satisfies Sitemap<Metadata>;
