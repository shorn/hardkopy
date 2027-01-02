/* Routes that are worked out from where the pages' files are, for a site that would
   rather not type them. Hardkopy never calls this, so a site that wants another rule
   writes a function of its own in its place. */
import type { Page } from '#hardkopy/declaration/sitemap.ts';
import { srcUrl } from '#hardkopy/internal/site/routes.ts';

/** A page that needs no route yet. A page's module is one if it exports src, metadata
    and body, as in `import * as why from './page/intro/why.tsx'`. */
export interface PageFile<Metadata> extends Omit<Page<Metadata>, 'route'> {
  route?: string | undefined;
}

/** The pages, each with a route. One that has none gets it from its file, and the
    file has to be in the folder `pageRoot`: intro/why.tsx and intro/why/index.tsx both
    give '/intro/why', and index.tsx gives '/'.

      const pageRoot = new URL('./page/', import.meta.url);

      pages: withRoutesFromFiles([home, why, { ...about, route: '/about-us' }], pageRoot),

    Renaming or moving a file then changes the page's public address, and breaks every
    link to it from another website. To keep the old address, give the page that route
    in the list, as `about` has above, or declare a redirect. A route can be one of the
    page's own exports too, but then tsc can't tell when its name is misspelt. */
export function withRoutesFromFiles<Metadata>(
  pages: readonly PageFile<Metadata>[],
  pageRoot: URL,
): Page<Metadata>[] {
  return pages.map((page, i) => ({
    ...page,
    route: page.route ?? routeFromFile(srcUrl(page.src, `page #${i}`), pageRoot),
  }));
}

function routeFromFile(src: string, pageRoot: URL): string {
  const file = decodeURIComponent(src);
  const folder = decodeURIComponent(pageRoot.href).replace(/\/*$/, '/');
  if (!file.startsWith(folder)) {
    throw new Error(`page ${file} isn't in ${folder}, so it has to have a route of its own in the sitemap`);
  }
  const withoutExtension = file.slice(folder.length).replace(/\.[^./]+$/, '');
  return `/${withoutExtension.replace(/(^|\/)index$/, '')}`;
}
