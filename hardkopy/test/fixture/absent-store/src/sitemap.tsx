/* An ordinary one-page site. This fixture's defect is not in src/ at all: it
   has no store/ directory, and the test names one — the misconfiguration a
   fresh checkout presents before the store is pulled. internal/source/stage.ts
   refuses it.

   The store location lives in the test because it is a bootstrap reference
   (design/rules.md) — prepare reads it on bare node before the typed world
   exists, and here the test is what stands in for a consumer-project's own
   script/prepare.ts. */
import type { ReactNode } from 'react';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';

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
    { route: '/', src: import.meta, metadata: { title: 'Absent store' }, body: () => <h1>staged</h1> },
  ],
  layout,
} satisfies Sitemap<Metadata>;
