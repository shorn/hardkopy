/* One deliberate defect: the page emits the id "dup" twice — invalid HTML
   that silently breaks every fragment link and aria ref to it.
   internal/link-audit.ts refuses at compose. */
import type { ReactNode } from 'react';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';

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
      metadata: { title: 'Duplicate id' },
      body: () => (
        <>
          <p id="dup">one</p>
          <p id="dup">two</p>
        </>
      ),
    },
  ],
  shell,
} satisfies Sitemap<Metadata>;
