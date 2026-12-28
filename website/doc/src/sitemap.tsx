import rehypeShiki from '@shikijs/rehype';
import { withRoutesFromFiles } from 'hardkopy/declaration/routes-from-files';
import type { Sitemap } from 'hardkopy/declaration/sitemap';
import { openInNewTab, rehypePlugin } from 'hardkopy/declaration/transform';
import { NewTabIcon } from '#src/component/NewTabIcon.tsx';
import { NotFound, src as notFoundSrc } from '#src/component/NotFound.tsx';
import { layout } from '#src/component/layout.tsx';
import { feed } from '#src/feed.ts';
import type { Metadata } from '#src/metadata.ts';
import { pageTable } from '#src/page-table.ts';
import { checkRepoLinks } from '#src/repo-link.ts';
import { canonicalBase } from '#src/site.ts';
import globalCss from './global.css';

// page/intro/why.tsx is at /intro/why, so renaming a page's file changes its address.
const pageRoot = new URL('./page/', import.meta.url);

export default {
  siteUrls: [canonicalBase],
  pages: withRoutesFromFiles(pageTable, pageRoot),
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
