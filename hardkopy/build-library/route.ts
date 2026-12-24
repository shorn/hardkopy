/* The typed page link for TSX: import the target page's exported identity and
   ask for its URL.

     import { src as gradle } from '#src/page/blog/2022/java17-gradle-upgrade/index.tsx';
     <a href={routeTo(gradle)}>the gradle article</a>

   The import is the reference — tsc checks it, go-to-definition lands on the
   page, deleting the page is a compile error — and the URL it resolves to has
   the page's actual route, declared or derived, so a route override never
   breaks a link. Chain-free where a relative md ref is not: `#src/…` is
   absolute.

   Resolution needs the compile's route table, which exists only while a page
   renders; calling this anywhere else is fatal by design, not by accident. */
import { hrefForSrc } from '#hardkopy/internal/routes.ts';

/** The URL of the page whose `export const src = import.meta;` this is: the
    page's route, with the site's prefix in front when it has one
    (BuildOptions.canonicalBase). Fatal when no page claims the module, naming
    it. */
export function routeTo(src: ImportMeta): string {
  return hrefForSrc(src, 'routeTo');
}
