/* One page carrying the three image-module shapes the contract pins:
   - big.gif — committed, over the inline limit: emitted, byte-identical,
     default and url exports agree
   - dot.png — committed, under the limit: default is a data: URI, url still
     names an emitted file
   - mirrored.png — in the store only: the short ref resolves through the
     out/asset-root fallback */
import type { ReactNode } from 'react';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';
import big, { url as bigUrl } from './big.gif';
import dot, { url as dotUrl } from './dot.png';
import mirrored, { url as mirroredUrl } from './mirrored.png';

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
      route: '/', src: import.meta,
      metadata: { title: 'Images' },
      body: () => (
        <>
          <img id="big" src={big} alt="big" />
          <img id="big-url" src={bigUrl} alt="big url" />
          <img id="dot" src={dot} alt="dot" />
          <img id="dot-url" src={dotUrl} alt="dot url" />
          <img id="mirrored" src={mirrored} alt="mirrored" />
          <img id="mirrored-url" src={mirroredUrl} alt="mirrored url" />
        </>
      ),
    },
  ],
  layout,
} satisfies Sitemap<Metadata>;
