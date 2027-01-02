/* Defect: seven pairs of things that can't both be published. internal/site/clash.ts
   refuses them all at once, naming both of each pair:
   - /About and /about, whose files differ only in capitals
   - /Team/a and /team/b, whose folders do. The redirect from /team/c needs the
     same folder as /team/b, so it's the same problem and not one more
   - two redirects from /café. One has its é as one character, and the other as an
     e and an accent
   - /x and /x.html/y, whose files would be x.html and x.html/y.html
   - the page /help and public/help.html, which are one file
   - public/sitemap.xml and the one that the build writes, which are one address.
     The build only writes it when the test gives it a canonicalBase
   - the not-found page and public/404.html, which are one file */
import type { ReactNode } from 'react';
import type { Page, Sitemap } from '#hardkopy/declaration/sitemap.ts';
import { src as aboutSrc } from './about/index.ts';
import { src as aboutUsSrc } from './about-us/index.ts';
import { src as helpSrc } from './help/index.ts';
import { src as teamASrc } from './team-a/index.ts';
import { src as teamBSrc } from './team-b/index.ts';
import { src as xSrc } from './x/index.ts';
import { src as ySrc } from './y/index.ts';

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

const page = (route: string, src: ImportMeta): Page<Metadata> => ({
  route,
  src,
  metadata: { title: route },
  body: () => <h1>{route}</h1>,
});

export default {
  pages: [
    page('/', import.meta),
    page('/About', aboutSrc),
    page('/about', aboutUsSrc),
    page('/Team/a', teamASrc),
    page('/team/b', teamBSrc),
    page('/x', xSrc),
    page('/x.html/y', ySrc),
    page('/help', helpSrc),
  ],
  redirects: [
    { from: '/team/c', to: '/' },
    { from: '/caf\u00e9', to: '/' },
    { from: '/cafe\u0301', to: '/' },
  ],
  notFound: { src: import.meta, metadata: { title: 'Not found' }, body: () => <h1>not found</h1> },
  layout,
} satisfies Sitemap<Metadata>;
