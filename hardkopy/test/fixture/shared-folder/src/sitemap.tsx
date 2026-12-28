/* A clean site whose pages' files are in no particular place, and which works its
   routes out with withRoutesFromFiles:
   - what.tsx, why.tsx and the not-found page share the folder guide/, with a
     component that isn't a page
   - "guide/my page.tsx" has a space in its name, so the site gives it a route of its own
   - guide/part/index.tsx has a folder of its own

   links.md has every way for a link to name a page's file. */
import type { ReactNode } from 'react';
import { routeTo } from '#hardkopy/build-library/route.ts';
import { withRoutesFromFiles } from '#hardkopy/declaration/routes-from-files.ts';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';
import * as myPage from './guide/my page.tsx';
import * as notFound from './guide/not-found.tsx';
import * as part from './guide/part/index.tsx';
import * as what from './guide/what.tsx';
import * as why from './guide/why.tsx';
import links from './links.md';

interface Metadata {
  title: string;
}

const TypedLink = () => <a href={routeTo(what.src)}>routeTo</a>;

const Home = () => (
  <>
    {links()}
    <TypedLink />
  </>
);

const pageRoot = new URL('./', import.meta.url);

export default {
  pages: withRoutesFromFiles(
    [
      { src: import.meta, route: '/', metadata: { title: 'Home' }, body: Home },
      { ...myPage, route: '/named' },
      what,
      why,
      part,
    ],
    pageRoot,
  ),
  notFound,
  layout: (body: ReactNode, { title }: Metadata): ReactNode => (
    <html lang="en">
      <head>
        <title>{title}</title>
      </head>
      <body>{body}</body>
    </html>
  ),
} satisfies Sitemap<Metadata>;
