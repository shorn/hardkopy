/* One deliberate defect: src/prose.md LINKS an image — [grab it](./photo.png)
   — rather than embedding it. No image URL exists to link until something
   imports it, so the href could only dangle; internal/md-transform.ts refuses
   at transform, pointing at the ![]() form. */
import type { ReactNode } from 'react';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';
import prose from './prose.md';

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
  pages: [{ route: '/', src: import.meta, metadata: { title: 'Link to image' }, body: prose }],
  shell,
} satisfies Sitemap<Metadata>;
