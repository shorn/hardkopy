/* One picture of each kind that the image fixture lacks, imported in TSX and
   embedded from markdown. camera.JPG has its extension in capitals, as cameras
   write it. The drawing is over the inline limit, and the others are under it.
   Its name has a space, which an address escapes. */
import type { ReactNode } from 'react';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';
import { url as jpg } from './camera.JPG';
import drawing, { url as svg } from './my drawing.svg';
import { url as avif } from './photo.avif';
import { url as jpeg } from './photo.jpeg';
import { url as webp } from './photo.webp';
import Prose from './prose.md';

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
  pages: [
    {
      route: '/',
      src: import.meta,
      metadata: { title: 'Image kinds' },
      body: () => (
        <>
          <img id="camera.JPG" src={jpg} alt="" />
          <img id="my drawing.svg" src={svg} alt="" />
          <img id="photo.avif" src={avif} alt="" />
          <img id="photo.jpeg" src={jpeg} alt="" />
          <img id="photo.webp" src={webp} alt="" />
          <img id="drawing" src={drawing} alt="" />
          <Prose />
        </>
      ),
    },
  ],
  shell,
} satisfies Sitemap<Metadata>;
