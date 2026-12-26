/* One deliberate defect: a path with single backslashes in a template. `\\x` starts an
   escape in JavaScript, and this one isn't a right one. A tag then gets no text for
   that part of the template, so everything around the path would be missing from
   the page. internal/md-ast.ts refuses. */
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

const Install = () => md`
  # Install

  Unpack it in C:\xampp\htdocs, and start it.
`;

export default {
  pages: [{ route: '/', src: import.meta, metadata: { title: 'Install' }, body: Install }],
  shell,
} satisfies Sitemap<Metadata>;
