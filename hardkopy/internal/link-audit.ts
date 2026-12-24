/* Every emitted <a href> checked against what the artifact actually serves —
   the net under the typed forms. md refs and routeTo were resolved (and so
   checked) while pages rendered; what reaches here unchecked is the raw
   string href TSX may always write, and every #fragment, which no earlier
   point can check because the target page's ids exist only once every page
   has rendered.

   Scope is '/'-rooted hrefs: a scheme is external by definition, and a
   relative href has no meaning the audit can hold it to (it resolves against
   whatever URL the page was reached by). Like the css url() audit, this
   collects everything wrong and refuses once, listing all of it — a broken
   link found one build at a time is the failure contract on an instalment
   plan. */
import {
  isExternalRef,
  nearestName,
  nearestRoute,
  routeOfPageFile,
} from '#hardkopy/internal/routes.ts';
import type { RenderedPage } from '#hardkopy/internal/prerender.tsx';

/* Both patterns demand a literal tag-open context, and that is what keeps a
   code sample from polluting the audit: react-dom (19.2.7) escapes < > & " '
   in text AND attribute values, and shiki (4.2.0) escapes highlighted code,
   so a literal `<a ` or `<x … id="` occurs only at a real element. The href
   must sit after whitespace, or `data-href="…"` would be read as the link.
   What this deliberately does not see: attributes an author single-quotes
   inside dangerouslySetInnerHTML raw HTML — the audit reads the double-quoted
   form everything React emits. */
const HREF_RE = /<a\s(?:[^<>]*?\s)?href="([^"]*)"/gi;
const ID_RE = /<[a-z][^<>]*?\sid="([^"]*)"/gi;

/** React attribute-escapes what it emits (react-dom 19.2.7); the audit
    compares against declared routes, so the five entities come back out
    first. */
const unescapeAttr = (value: string): string =>
  value
    .replaceAll('&amp;', '&')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&#x27;', "'");

const matchAll = (re: RegExp, html: string): string[] =>
  [...html.matchAll(re)].map((m) => unescapeAttr(m[1] ?? ''));

/** A page's ids, with duplicates reported to `failures` — a duplicate id is
    invalid HTML that silently breaks every fragment link and aria ref to it. */
function pageIds(page: RenderedPage, failures: string[]): Set<string> {
  const ids = new Set<string>();
  for (const id of matchAll(ID_RE, page.html)) {
    if (ids.has(id)) failures.push(`${page.route}: duplicate id "${id}" — ids must be unique within a page`);
    ids.add(id);
  }
  return ids;
}

function checkFragment(
  page: RenderedPage,
  href: string,
  target: string,
  ids: Set<string> | undefined,
  failures: string[],
): void {
  const fragment = href.slice(href.indexOf('#') + 1);
  if (ids === undefined || ids.has(fragment)) return;
  failures.push(
    `${page.route}: link ${href} — ${target} has no id "${fragment}"${nearestName(fragment, ids)}`,
  );
}

/** One href's verdict, appended to `failures` when it is broken. */
function checkHref(
  page: RenderedPage,
  href: string,
  routes: ReadonlySet<string>,
  redirectFroms: ReadonlyMap<string, string>,
  served: ReadonlySet<string>,
  idsByRoute: ReadonlyMap<string, Set<string>>,
  ownIds: Set<string>,
  failures: string[],
): void {
  if (href === '' || isExternalRef(href)) return;
  if (href.startsWith('#')) {
    // bare '#' is the scroll-to-top idiom, not a fragment to look up
    if (href !== '#') checkFragment(page, href, 'this page', ownIds, failures);
    return;
  }
  if (!href.startsWith('/')) return;

  const withoutFragment = href.includes('#') ? href.slice(0, href.indexOf('#')) : href;
  const path = withoutFragment.includes('?')
    ? withoutFragment.slice(0, withoutFragment.indexOf('?'))
    : withoutFragment;

  const redirectTo = redirectFroms.get(path);
  if (redirectTo !== undefined) {
    failures.push(
      `${page.route}: link ${href} points at a redirect — link its target ${redirectTo} directly`,
    );
    return;
  }
  if (routes.has(path)) {
    if (href.includes('#')) checkFragment(page, href, path, idsByRoute.get(path), failures);
    return;
  }
  const pageRoute = routeOfPageFile(path, routes);
  if (pageRoute !== undefined) {
    failures.push(
      `${page.route}: link ${href} names a page's file, not its URL — link ${pageRoute}`,
    );
    return;
  }
  if (served.has(path)) return;
  failures.push(
    `${page.route}: link ${href} matches no declared route or emitted file${nearestRoute(path, routes)}`,
  );
}

/** Audit every page Hardkopy is about to emit (the notFound page included —
    its links break like any other page's). `served` is every '/'-rooted file
    path the artifact serves beside the routes; the pages' own .html files,
    redirect stubs and 404.html are deliberately not in it — none is a thing
    the site's own links may point at. */
export function auditLinks(
  pages: readonly RenderedPage[],
  routes: ReadonlySet<string>,
  redirectFroms: ReadonlyMap<string, string>,
  served: ReadonlySet<string>,
): void {
  const failures: string[] = [];
  const idsByRoute = new Map<string, Set<string>>();
  const ids = pages.map((page) => {
    const own = pageIds(page, failures);
    if (routes.has(page.route)) idsByRoute.set(page.route, own);
    return own;
  });

  pages.forEach((page, i) => {
    for (const href of matchAll(HREF_RE, page.html)) {
      checkHref(page, href, routes, redirectFroms, served, idsByRoute, ids[i]!, failures);
    }
  });

  if (failures.length > 0) {
    throw new Error(`[compose] broken page references:\n  ${failures.join('\n  ')}`);
  }
}
