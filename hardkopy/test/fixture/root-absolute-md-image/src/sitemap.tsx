/* One deliberate defect, in the prose: src/prose.md references /foo.png
   root-absolutely. A prose ref is relative (checked) or http(s) (external) —
   internal/source/md-transform.ts refuses anything else at transform time. */
import type { ReactNode } from 'react';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';
import prose from './prose.md';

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
  pages: [{ route: '/', src: import.meta, metadata: { title: 'Root-absolute md image' }, body: prose }],
  layout,
} satisfies Sitemap<Metadata>;
