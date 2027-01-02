/* One deliberate defect, in the prose: src/prose.md references ./missing.png,
   which exists nowhere. The generated md module imports it, so
   internal/source/published-kind.ts refuses the build naming the .md file as the
   importer. */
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
  pages: [{ route: '/', src: import.meta, metadata: { title: 'Dangling md image' }, body: prose }],
  layout,
} satisfies Sitemap<Metadata>;
