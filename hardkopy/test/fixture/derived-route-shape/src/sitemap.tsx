/* One deliberate defect: the site works its route out from its file, in a
   folder named "bad name", and a route can't have a space in it. internal/site/routes.ts
   refuses it like any other. */
import type { ReactNode } from 'react';
import { withRoutesFromFiles } from '#hardkopy/declaration/routes-from-files.ts';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';
import badBody, { src as badSrc } from './bad name/index.tsx';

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
  pages: withRoutesFromFiles(
    [{ src: badSrc, metadata: { title: 'Bad name' }, body: badBody }],
    new URL('.', import.meta.url),
  ),
  layout,
} satisfies Sitemap<Metadata>;
