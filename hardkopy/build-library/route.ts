/* The typed page link for TSX: import the target page's exported identity and
   ask for its route.

     import { src as gradle } from '#src/page/blog/2022/java17-gradle-upgrade/index.tsx';
     <a href={routeTo(gradle)}>the gradle article</a>

   The import is the reference — tsc checks it, go-to-definition lands on the
   page, deleting the page is a compile error — and the route it resolves to is
   the page's actual one, declared or derived, so a route override never breaks
   a link. Chain-free where a relative md ref is not: `#src/…` is absolute.

   Resolution needs the compile's route table, which exists only while a page
   renders; calling this anywhere else is fatal by design, not by accident. */
import { routeForSrc } from '#hardkopy/internal/routes.ts';

/** The route of the page whose `export const src = import.meta;` this is.
    Fatal when no page claims the module, naming it. */
export function routeTo(src: ImportMeta): string {
  return routeForSrc(src, 'routeTo');
}
