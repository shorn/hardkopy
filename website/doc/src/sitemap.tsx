/// <reference types="vite/types/importMeta.d.ts" />
import rehypeShiki from '@shikijs/rehype';
import { withRoutesFromFiles } from 'hardkopy/declaration/routes-from-files';
import type { Page, Sitemap } from 'hardkopy/declaration/sitemap';
import { openInNewTab, rehypePlugin } from 'hardkopy/declaration/transform';
import { NewTabIcon } from '#src/component/NewTabIcon.tsx';
import { NotFound, src as notFoundSrc } from '#src/component/NotFound.tsx';
import { layout } from '#src/component/layout.tsx';
import { feed } from '#src/feed.ts';
import { pagesIn } from '#src/find-page.ts';
import type { Metadata } from '#src/metadata.ts';
import { checkRepoLinks } from '#src/repo-link.ts';
import { canonicalBase } from '#src/site.ts';
import globalCss from './global.css';

// page/intro/why.tsx is at /intro/why, so renaming a page's file changes its address.
const pageRoot = new URL('./page/', import.meta.url);

/** Every page of the site. A new one only needs its file. */
export const pages: readonly Page<Metadata>[] = withRoutesFromFiles(
  pagesIn(import.meta.glob<object>('./page/**/*.tsx', { eager: true })),
  pageRoot,
);

export default {
  siteUrls: [canonicalBase],
  pages,
  layout,
  stylesheets: [globalCss],
  feeds: [feed],
  // No page was ever at /demo. It's there so that /example can show a redirect.
  redirects: [{ from: '/demo', to: '/example' }],
  notFound: {
    src: notFoundSrc,
    metadata: { title: 'Page not found', description: 'This page does not exist.' },
    body: NotFound,
  },
  transforms: [
    openInNewTab(<NewTabIcon />),
    rehypePlugin(rehypeShiki, { theme: 'github-dark', langs: [], lazy: true }),
  ],
  checks: [checkRepoLinks],
} satisfies Sitemap<Metadata>;
