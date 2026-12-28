/* What a site declares with a route, as pages and redirects of the model
   (internal/model.ts), and the not-found page, which has none.

   Checking a route spans build and dev, so those errors carry no phase prefix
   and name files and routes instead (the image-resolution precedent,
   lifecycle.md).

   A route is a path inside the site. A page's URL is the route with the site's
   prefix in front (internal/address.ts). */
import { relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizePath } from 'vite';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';
import { refuseBadPath } from '#hardkopy/internal/address.ts';
import { redirectStubHtml } from '#hardkopy/internal/document.ts';
import type { SiteNotFoundPage, SitePage, SiteRedirect } from '#hardkopy/internal/model.ts';
import { nearestRoute } from '#hardkopy/internal/nearest.ts';

/** The file that a route is emitted as: the route with `.html` added. It's one mapping
    for pages and redirect stubs, so '/' means index.html to both. */
const routeToOutFile = (route: string): string =>
  route === '/' ? 'index.html' : `${route.slice(1)}.html`;

/** How a message about a page's contents names the page: by its route. The
    not-found page has none, and its file's name stands in. */
export const pageLabel = ({ address }: SitePage | SiteNotFoundPage): string => address ?? '/404';

/** The address of a page's own file, from the page's src. `at` names the page (or the
    caller) in the refusal. */
export function srcUrl(src: ImportMeta | undefined, at: string): string {
  if (src?.url === undefined) {
    throw new Error(
      `${at} has no src — every page module exports its identity: export const src = import.meta;`,
    );
  }
  return src.url;
}

/** The path of a page's own file, from the root. */
export const srcToRootRel = (src: ImportMeta, root: string, at: string): string =>
  normalizePath(relative(root, fileURLToPath(srcUrl(src, at))));

/** Every page that the site declares. Fatal here, not at render: a misdeclared
    sitemap should stop a build before any page renders, and give dev its overlay on
    the first request. */
export function declaredPages(
  { pages }: Sitemap<unknown>,
  root: string,
  markdownIn: (src: string) => readonly string[],
): SitePage[] {
  return pages.map((declared, i) => {
    // In a build tsc finds a missing route first, but dev doesn't run tsc.
    const route: string | undefined = declared.route;
    const src = srcToRootRel(declared.src, root, `page ${route ?? `#${i}`}`);
    if (route === undefined) {
      throw new Error(
        `page ${src} has no route — write one in the sitemap, such as route: '/pricing', or work it out ` +
          "there from the file's name with withRoutesFromFiles (hardkopy/declaration/routes-from-files)",
      );
    }
    refuseBadPath(route, `page ${src}`);
    return {
      kind: 'page',
      name: `the page ${route} (${src})`,
      address: route,
      file: routeToOutFile(route),
      src,
      markdown: markdownIn(src),
      declared,
    };
  });
}

/** The not-found page that the site declares, if it does. */
export function declaredNotFound(
  { notFound }: Sitemap<unknown>,
  root: string,
  markdownIn: (src: string) => readonly string[],
): SiteNotFoundPage | undefined {
  if (notFound === undefined) return undefined;
  const name = 'the not-found page';
  const src = srcToRootRel(notFound.src, root, name);
  return { name, address: undefined, file: '404.html', src, markdown: markdownIn(src), declared: notFound };
}

/** Every redirect that the site declares, each to one of its pages. */
export function declaredRedirects(
  { redirects = [] }: Sitemap<unknown>,
  pages: readonly SitePage[],
  siteUrl: URL | undefined,
): SiteRedirect[] {
  return redirects.map(({ from, to }) => {
    refuseBadPath(from, `redirect ${from} -> ${to}`);
    refuseBadPath(to, `redirect ${from} -> ${to}`);
    const page = pages.find(({ address }) => address === to);
    if (page === undefined) {
      throw new Error(
        `redirect ${from} -> ${to}: ${to} is not a declared route${nearestRoute(to, pages)}`,
      );
    }
    return {
      kind: 'redirect',
      name: `the redirect from ${from} to ${to}`,
      address: from,
      file: routeToOutFile(from),
      to: page,
      content: { text: redirectStubHtml(to, siteUrl) },
    };
  });
}
