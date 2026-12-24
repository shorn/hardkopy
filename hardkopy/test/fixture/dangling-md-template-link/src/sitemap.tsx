/* One deliberate defect: an inline md template carries a rooted link to a
   route nobody declares. Templates have no file to resolve relative refs
   against, but a rooted route ref is checked exactly as a .md file link is —
   at render, where the route table exists. */
import type { ReactNode } from 'react';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';
import { md } from './md-vocabulary.tsx';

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
      metadata: { title: 'Template link' },
      body: () => <>{md`A [busted](/definitely-not-a-route) template link.`}</>,
    },
  ],
  shell,
} satisfies Sitemap<Metadata>;
