/* One deliberate defect, in every place that it can be: the page names a file by
   its place in the project. An import gives such an address for a file that isn't
   a picture, and an author can type one. dev serves them, and the built site
   doesn't have them. internal/link-audit.ts refuses. It doesn't refuse these:
   - the form's action, which a program on the host answers
   - the picture with the very long address, which is somebody else's
   - the island's label, which is only a text */
import type { ReactNode } from 'react';
import { Island } from '#hardkopy/build-library/island.tsx';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';
import clip from './clip.mp4';
import sitePack from './pack.ts';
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
    <video src="/media/tour.mp4" />
    <form action="/api/contact.php" />
    <object data={priceList} />
    <a href={priceList}>Prices</a>
    <Island name="Player" props={{ clips: [{ src: clip }], label: '/src/menu.ts' }} />
    <a href="/src/sitemap.tsx">Home</a>
    <img src="/public/logo.svg" alt="" />
    <img src="/src/team.png" alt="" />
    <link rel="preload" href="/src/body.woff2" as="font" />
    <script type="module" src="/src/menu.ts" />
    <img src={`/chart/${'x'.repeat(5000)}`} alt="" />
  </>
);

export default {
  pages: [{ route: '/', src: import.meta, metadata: { title: 'Unpublished file' }, body: Home }],
  shell,
  pack: sitePack,
} satisfies Sitemap<Metadata>;
