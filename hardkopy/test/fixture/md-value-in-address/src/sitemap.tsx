/* One deliberate defect: an md template has a value inside a link's address.
   internal/md-ast.ts refuses it, because a value can only go where text goes. */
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

const version = 'v2';

export default {
  pages: [
    {
      route: '/',
      src: import.meta,
      metadata: { title: 'Value in an address' },
      body: () => <>{md`Read [the manual](https://example.com/${version}/manual).`}</>,
    },
  ],
  shell,
} satisfies Sitemap<Metadata>;
