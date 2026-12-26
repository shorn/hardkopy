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
   plan.

   Every other '/'-rooted URL on a page, such as an image's src or a form's
   action, is refused in two cases. Both work in dev and break once the site is
   published:
   - it lacks the site's prefix (internal/address.ts)
   - it names a file of the project that the site doesn't have, such as
     /src/clip.mp4. That is what an import gives for a kind of file that Hardkopy
     doesn't publish
   Whether anything else is there is not checked. The host can have it, and for a
   form's action it usually does. */
import { statSync } from 'node:fs';
import { basename, join } from 'node:path';
import { decodePath, outsideSite, withoutPrefix } from '#hardkopy/internal/address.ts';
import {
  isExternalRef,
  nearestName,
  nearestRoute,
  routeOfPageFile,
  type RouteTable,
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
/** An element that has attributes: its name, and the attributes as text. */
const ELEMENT_RE = /<([a-z][^\s<>/]*)(\s[^<>]*)>/gi;
/** The attributes that hold a URL. `data` is an <object>'s, and `content` is a
    <meta>'s, which often holds something else (urlsIn). */
const URL_ATTRIBUTE_RE =
  /\s(src|href|xlink:href|poster|srcset|imagesrcset|style|action|formaction|data|cite|content)="([^"]*)"/gi;
/** The name of a <meta> whose content is a URL, as og:image is. Any other can
    have a text that happens to start with a `/`. */
const URL_META_RE = /\s(?:property|name|itemprop)="(?:[^"]*[:-])?(?:image|url|secure_url|video|audio|player|logo)"/i;
/** The content of a <meta http-equiv="refresh">, such as `0;url=/next`. */
const REFRESH_RE = /^\s*\d+\s*[;,]\s*url=["']?([^"']*)/i;
/** One image of a srcset: a URL, and then the size it is for, if it has one. A
    comma ends the image and can also be part of its URL, as in a data: URI, so
    the URL runs to the next space and only a comma at its very end is not in
    it. */
const SRCSET_IMAGE_RE = /[\s,]*(\S*[^\s,])(?:,|\s+[^,]*|$)/g;
/** A url() in a style. */
const STYLE_URL_RE = /url\(\s*["']?([^"')]*)/g;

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
  const fragment = decodePath(href.slice(href.indexOf('#') + 1));
  if (ids === undefined || ids.has(fragment)) return;
  failures.push(
    `${page.route}: link ${href} — ${target} has no id "${fragment}"${nearestName(fragment, ids)}`,
  );
}

/** One href's verdict, appended to `failures` when it is broken. A message
    names URLs as the author has to write them, so with the prefix. */
function checkHref(
  page: RenderedPage,
  href: string,
  { prefix, routes, redirectFroms }: RouteTable,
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
  const urlPath = withoutFragment.includes('?')
    ? withoutFragment.slice(0, withoutFragment.indexOf('?'))
    : withoutFragment;

  const inSite = withoutPrefix(urlPath, prefix);
  if (inSite === undefined) {
    failures.push(`${page.route}: link ${href} ${outsideSite(urlPath, prefix)}`);
    return;
  }
  const path = decodePath(inSite);
  const redirectTo = redirectFroms.get(path);
  if (redirectTo !== undefined) {
    failures.push(
      `${page.route}: link ${href} points at a redirect — link its target ${prefix}${redirectTo} directly`,
    );
    return;
  }
  if (routes.has(path)) {
    if (href.includes('#')) checkFragment(page, href, urlPath, idsByRoute.get(path), failures);
    return;
  }
  const pageRoute = routeOfPageFile(path, routes);
  if (pageRoute !== undefined) {
    failures.push(
      `${page.route}: link ${href} names a page's file, not its URL — link ${prefix}${pageRoute}`,
    );
    return;
  }
  if (served.has(path)) return;
  failures.push(
    `${page.route}: link ${href} matches no declared route or emitted file${nearestRoute(path, routes, prefix)}`,
  );
}

/** The URLs in one attribute: a list of them for srcset and style, the ones that
    a <meta> has among other things, and the whole value for any other.
    `attributes` is all of the element's. */
function urlsIn(attribute: string, value: string, attributes: string): string[] {
  const listed = (re: RegExp): string[] => [...value.matchAll(re)].map((m) => m[1] ?? '');
  switch (attribute.toLowerCase()) {
    case 'srcset':
    case 'imagesrcset':
      return listed(SRCSET_IMAGE_RE);
    case 'style':
      return listed(STYLE_URL_RE);
    case 'content': {
      const refreshTo = REFRESH_RE.exec(value)?.[1];
      if (refreshTo !== undefined) return [refreshTo];
      return URL_META_RE.test(attributes) ? [value] : [];
    }
    default:
      return [value];
  }
}

/** What is wrong with a '/'-rooted URL that isn't a link's, or undefined. */
function problemWithUrl(
  url: string,
  { prefix, root, routes }: RouteTable,
  served: ReadonlySet<string>,
): string | undefined {
  const inSite = withoutPrefix(url, prefix);
  if (inSite === undefined) return outsideSite(url, prefix);
  const path = decodePath(inSite.replace(/[?#].*$/, ''));
  if (served.has(path) || routes.has(path)) return undefined;
  // Vite's dev URL for a file outside the project starts with /@fs/ (vite 8.0.16)
  const isFile =
    path.startsWith('/@fs/') || statSync(join(root, path), { throwIfNoEntry: false })?.isFile();
  if (!isFile) return undefined;
  return `is a file of the project that the built site doesn't have — put it in public/, and write the address it then has: ${prefix}/${basename(path)}`;
}

/** Refuses the wrong ones among a page's URLs, but for the href of a link, which
    checkHref has looked at already. */
function checkOtherUrls(
  page: RenderedPage,
  table: RouteTable,
  served: ReadonlySet<string>,
  failures: string[],
): void {
  // One message per URL, naming the last place that has it. React writes a
  // preload <link> of its own above an <img> (react-dom 19.2.7), and the author
  // would look for that link in vain.
  const placeByUrl = new Map<string, string>();
  for (const [, element = '', attributes = ''] of page.html.matchAll(ELEMENT_RE)) {
    for (const [, attribute = '', value = ''] of attributes.matchAll(URL_ATTRIBUTE_RE)) {
      if (element.toLowerCase() === 'a' && attribute.toLowerCase() === 'href') continue;
      for (const url of urlsIn(attribute, unescapeAttr(value), attributes)) {
        if (url.startsWith('/') && !isExternalRef(url)) {
          placeByUrl.set(url, `${attribute} of <${element}>`);
        }
      }
    }
  }
  for (const [url, place] of placeByUrl) {
    const problem = problemWithUrl(url, table, served);
    if (problem !== undefined) failures.push(`${page.route}: ${url} in the ${place} ${problem}`);
  }
}

/** Audit every page Hardkopy is about to emit (the notFound page included —
    its links break like any other page's). `served` is every file the
    artifact serves beside the routes, as a path inside the site; the pages'
    own .html files, redirect stubs and 404.html are deliberately not in it —
    none is a thing the site's own links may point at. */
export function auditLinks(
  pages: readonly RenderedPage[],
  table: RouteTable,
  served: ReadonlySet<string>,
): void {
  const failures: string[] = [];
  const idsByRoute = new Map<string, Set<string>>();
  const ids = pages.map((page) => {
    const own = pageIds(page, failures);
    if (table.routes.has(page.route)) idsByRoute.set(page.route, own);
    return own;
  });

  pages.forEach((page, i) => {
    for (const href of matchAll(HREF_RE, page.html)) {
      checkHref(page, href, table, served, idsByRoute, ids[i]!, failures);
    }
    checkOtherUrls(page, table, served, failures);
  });

  if (failures.length > 0) {
    throw new Error(`[compose] broken page references:\n  ${failures.join('\n  ')}`);
  }
}
