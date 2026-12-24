import type { Sitemap } from 'hardkopy/declaration/sitemap';
import { NotFound } from '#src/component/NotFound.tsx';
import { shell } from '#src/component/shell.tsx';
import type { Metadata } from '#src/metadata.ts';
import sitePack from '#src/pack.ts';
import { pageTable } from '#src/page-table.ts';

export default {
  pageRoot: new URL('./page/', import.meta.url).href,
  pages: pageTable,
  shell,
  pack: sitePack,
  notFound: {
    metadata: { title: 'Page not found', description: 'This page does not exist.' },
    body: NotFound,
  },
} satisfies Sitemap<Metadata>;
