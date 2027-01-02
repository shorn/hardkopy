/* The address of a page, for a link to it:

     import { src as limitations } from '#src/page/intro/limitations.tsx';
     <a href={routeTo(limitations)}>what Hardkopy doesn't do</a>

   The import is the reference. tsc checks it, go-to-definition leads to the page, and
   deleting the page is an error. Changing a page's route never breaks a link.

   This only works while the site is built. Code that runs in the browser gets an address as
   a prop of its island, `props={{ limitationsPage: routeTo(limitations) }}`. */
import type { PageSrc } from '#hardkopy/internal/site/page-address.ts';

/** The address of the page whose `export const src = import.meta;` this is: the page's
    route, with the site's prefix in front when it has one (BuildOptions.canonicalBase).
    Call it inside a function, because a page has no address while the files load. */
export function routeTo(src: ImportMeta): string {
  const { url, hardkopyPage: page } = src as PageSrc;
  if (page === undefined) {
    throw new Error(
      `routeTo: ${url} isn't a page in the sitemap, or has no address yet. A page only has one once every ` +
        "file is loaded, so routeTo can't be called at the top of a file",
    );
  }
  if (page.address === undefined) throw new Error(`routeTo: ${page.problem}`);
  return page.address;
}
