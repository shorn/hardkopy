/* One deliberate defect, in the prose: src/prose.md links ./missing-notes.tsx,
   which exists nowhere. internal/md-transform.ts refuses at transform, naming
   the .md file — the same moment a dangling md image fails. */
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
  pages: [{ route: '/', src: import.meta, metadata: { title: 'Dangling md link' }, body: prose }],
  shell,
} satisfies Sitemap<Metadata>;
