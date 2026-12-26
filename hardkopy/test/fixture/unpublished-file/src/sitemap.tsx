/* One deliberate defect: the page imports two files that aren't pictures. dev
   serves them from the project, and the built site doesn't have them.
   internal/link-audit.ts refuses. */
import type { ReactNode } from 'react';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';
import clip from './clip.mp4';
import priceList from './price-list.pdf?url';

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

const Home = () => (
  <>
    <video src={clip} />
    <object data={priceList} />
  </>
);

export default {
  pages: [{ route: '/', src: import.meta, metadata: { title: 'Unpublished file' }, body: Home }],
  shell,
} satisfies Sitemap<Metadata>;
