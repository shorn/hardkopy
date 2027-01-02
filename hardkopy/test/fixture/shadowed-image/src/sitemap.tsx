/* One deliberate defect: dup.png exists both beside the importer AND in the
   store (mirrored to out/asset-root by prepare), so the short ref is ambiguous.
   internal/source/published-kind.ts refuses it, naming both candidates. */
import type { ReactNode } from 'react';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';
import dup from './dup.png';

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
    { route: '/', src: import.meta, metadata: { title: 'Shadowed image' }, body: () => <img src={dup} alt="" /> },
  ],
  layout,
} satisfies Sitemap<Metadata>;
