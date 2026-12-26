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

   Every other '/'-rooted URL in an element's attributes, such as an image's src
   or a form's action, is refused in two cases:
   - it lacks the site's prefix (internal/address.ts)
   - it names a file of the project that the site doesn't have, such as
     /src/clip.mp4. That works in dev, and it is what an import gives for a kind
     of file that Hardkopy doesn't publish. An island's props are searched for
     these too
   Whether anything else is there is not checked, because the host can have it. A
   form's action isn't searched for files of the project either. What answers it is
   a program on the host, and the author can have that in the project. */
import { statSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { decodePath, outsideSite, withoutPrefix } from '#hardkopy/internal/address.ts';
import { elementsOf, idsIn, unescapeAttr } from '#hardkopy/internal/html.ts';
import { imageMime } from '#hardkopy/internal/image-kind.ts';
import {
  adviceForFile,
  isExternalRef,
  nearestName,
  nearestRoute,
  routeOfPageFile,
  type RouteTable,
} from '#hardkopy/internal/routes.ts';
import type { RenderedPage } from '#hardkopy/internal/prerender.tsx';

/** A link's address. It must sit after whitespace, or `data-href="…"` would be
    read as one. */
const HREF_RE = /<a\s(?:[^<>]*?\s)?href="([^"]*)"/gi;
/** An element that has attributes: its name, and the attributes as text. */
const ELEMENT_RE = /<([a-z][^\s<>/]*)(\s[^<>]*)>/gi;
/** The attributes that hold a URL. `data` is an <object>'s, and `content` is a
    <meta>'s, which often holds something else (urlsIn). */
const URL_ATTRIBUTE_RE =
  /\s(src|href|xlink:href|poster|srcset|imagesrcset|style|action|formaction|data|cite|content)="([^"]*)"/gi;
/** The name of a <meta> whose content is a URL for somebody outside the site, as
    og:image is. Any other can be for the site's own scripts, or have a text that
    happens to start with a `/`. */
const URL_META_RE =
  /\s(?:property|name|itemprop)="(?:og:url|og:(?:image|video|audio)(?::(?:secure_)?url)?|twitter:(?:image(?::src)?|player)|msapplication-tileimage|image)"/i;
/** A <meta> that sends the reader on, and its content, such as `0;url=/next`. The
    `url=` can be left out. */
const REFRESH_META_RE = /\shttp-equiv="refresh"/i;
const REFRESH_RE = /^\s*\d+\s*[;,]\s*(?:url\s*=\s*)?["']?([^"']*)/i;
/** The props of an island, as build-library/island.tsx writes them. */
const ISLAND_PROPS_RE = /<div class="island" data-island="([^"]*)" data-props="([^"]*)"/g;
/** One image of a srcset: a URL, and then the size it is for, if it has one. A
    comma ends the image and can also be part of its URL, as in a data: URI, so
    the URL runs to the next space and only a comma at its very end is not in
    it. */
const SRCSET_IMAGE_RE = /[\s,]*(\S*[^\s,])(?:,|\s+[^,]*|$)/g;
/** A url() in a style. */
const STYLE_URL_RE = /url\(\s*["']?([^"')]*)/g;

/** A page's ids, with duplicates reported to `failures` — a duplicate id is
    invalid HTML that silently breaks every fragment link and aria ref to it. */
function pageIds(page: RenderedPage, failures: string[]): Set<string> {
  const ids = new Set<string>();
  for (const id of idsIn(page.html)) {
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
  // what follows `:~:` isn't for the page, but tells the browser what to highlight
  const written = href.slice(href.indexOf('#') + 1).replace(/:~:.*$/, '');
  const fragment = decodePath(written);
  // a browser looks for the id as the address has it first, escapes included
  if (ids === undefined || ids.has(written) || ids.has(fragment)) return;
  // the top of the page, which has no id
  if (fragment === '' || /^top$/i.test(fragment)) return;
  failures.push(
    `${page.route}: link ${href} — ${target} has no id "${fragment}"${nearestName(fragment, ids)}`,
  );
}

/** One href's verdict, appended to `failures` when it is broken. A message
    names URLs as the author has to write them, so with the prefix. */
function checkHref(
  page: RenderedPage,
  href: string,
  table: RouteTable,
  served: ReadonlySet<string>,
  idsByRoute: ReadonlyMap<string, Set<string>>,
  ownIds: Set<string>,
  failures: string[],
): void {
  const { prefix, routes, redirectFroms } = table;
  if (href === '' || isExternalRef(href)) return;
  if (href.startsWith('#')) {
    checkFragment(page, href, 'this page', ownIds, failures);
    return;
  }
  if (!href.startsWith('/')) return;

  const withoutFragment = href.includes('#') ? href.slice(0, href.indexOf('#')) : href;
  const urlPath = withoutFragment.includes('?')
    ? withoutFragment.slice(0, withoutFragment.indexOf('?'))
    : withoutFragment;

  const inSite = withoutPrefix(urlPath, prefix);
  if (inSite === undefined) {
    failures.push(`${page.route}: link ${href} ${outsideSite(href, prefix)}`);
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
  const problem =
    problemWithFile(path, table) ??
    `matches no declared route or emitted file${nearestRoute(path, routes, prefix)}`;
  failures.push(`${page.route}: link ${href} ${problem}`);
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
      if (URL_META_RE.test(attributes)) return [value];
      const next = REFRESH_META_RE.test(attributes) ? REFRESH_RE.exec(value)?.[1] : undefined;
      return next === undefined ? [] : [next];
    }
    default:
      return [value];
  }
}

/** Also false for a path that no file can have, such as one that is too long. */
const isFile = (path: string): boolean => {
  try {
    return statSync(path).isFile();
  } catch {
    return false;
  }
};

const CODE_RE = /\.(?:[cm]?[jt]sx?|css|less|s[ac]ss|styl)$/i;
const FONT_RE = /\.(?:woff2?|ttf|otf|eot)$/i;

/** What is wrong with a path that the site doesn't have, if it is the place of a
    page or a file in the project. Undefined if there is no such thing. */
function problemWithFile(path: string, { prefix, root, byFile }: RouteTable): string | undefined {
  // normalize() because a browser never goes above the top with a `..`
  const file = posix.normalize(path).slice(1);
  const route = byFile.get(file) ?? (file.endsWith('.md') ? byFile.get(dirname(file)) : undefined);
  if (route !== undefined) {
    return `names a page by its place in the project — its address on the site is ${prefix}${route}`;
  }
  // Vite's dev URL for a file outside the project starts with /@fs/ (vite 8.4.6)
  if (!path.startsWith('/@fs/') && !isFile(join(root, file))) return undefined;
  if (file.startsWith('public/')) {
    return `names a file by its place in the project — ${adviceForFile(file, prefix)}`;
  }
  const problem = "is a file of the project that the built site doesn't have";
  if (imageMime(file) !== undefined) {
    return `${problem} — import the picture, without a ?url, and use the address that the import gives`;
  }
  if (FONT_RE.test(file)) return `${problem} — a font gets to the browser through a stylesheet in a pack`;
  if (CODE_RE.test(file)) {
    return `${problem} — scripts and styles get to the browser through a pack, so import it in one`;
  }
  // somebody can upload another folder of the project to the host by itself
  const otherwise = file.startsWith('src/') ? '' : ', or a full address if the host has the file anyway';
  return `${problem} — ${adviceForFile(file, prefix)}${otherwise}`;
}

/** A URL up to its query or its fragment. */
const withoutQuery = (url: string): string => url.replace(/[?#].*$/s, '');

/** What is wrong with a '/'-rooted URL that isn't a link's, or undefined. */
function problemWithUrl(
  url: string,
  attribute: string,
  table: RouteTable,
  served: ReadonlySet<string>,
): string | undefined {
  const inSite = withoutPrefix(withoutQuery(url), table.prefix);
  if (inSite === undefined) return outsideSite(url, table.prefix);
  const path = decodePath(inSite);
  if (served.has(path) || table.routes.has(path) || /^(?:form)?action$/i.test(attribute)) return undefined;
  return problemWithFile(path, table);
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
  const placeByUrl = new Map<string, { attribute: string; element: string }>();
  for (const [, element = '', attributes = ''] of page.html.matchAll(ELEMENT_RE)) {
    for (const [, attribute = '', value = ''] of attributes.matchAll(URL_ATTRIBUTE_RE)) {
      if (element.toLowerCase() === 'a' && attribute.toLowerCase() === 'href') continue;
      for (const url of urlsIn(attribute, unescapeAttr(value), attributes)) {
        if (url.startsWith('/') && !isExternalRef(url)) placeByUrl.set(url, { attribute, element });
      }
    }
  }
  for (const [url, { attribute, element }] of placeByUrl) {
    const problem = problemWithUrl(url, attribute, table, served);
    if (problem !== undefined) {
      failures.push(`${page.route}: ${url} in the ${attribute} of <${element}> ${problem}`);
    }
  }
}

/** Refuses an island whose props have the address of a file that only dev serves.
    Any other text in them can mean anything, so nothing else is checked, and only
    the kinds of file that an import gives an address for: an island can have the
    name of a page's own file, for a link to edit it. */
function checkIslandProps(
  page: RenderedPage,
  table: RouteTable,
  served: ReadonlySet<string>,
  isAsset: (file: string) => boolean,
  failures: string[],
): void {
  for (const [, island = '', props = ''] of page.html.matchAll(ISLAND_PROPS_RE)) {
    for (const text of textsInJson(unescapeAttr(props))) {
      if (!text.startsWith('/')) continue;
      const inSite = withoutPrefix(withoutQuery(text), table.prefix);
      if (inSite === undefined || !isAsset(inSite)) continue;
      const path = decodePath(inSite);
      const problem = served.has(path) ? undefined : problemWithFile(path, table);
      if (problem !== undefined) {
        failures.push(`${page.route}: ${text} in the props of the island ${island} ${problem}`);
      }
    }
  }
}

/** Every string in some JSON, however deep. None if it isn't JSON, which is for the
    browser to complain about (browser/activate.ts). */
function textsInJson(json: string): string[] {
  const texts: string[] = [];
  try {
    JSON.parse(json, (_key, value: unknown) => {
      if (typeof value === 'string') texts.push(value);
      return value;
    });
  } catch {
    return [];
  }
  return texts;
}

/** Audit every page Hardkopy is about to emit (the notFound page included —
    its links break like any other page's). `served` is every file the
    artifact serves beside the routes, as a path inside the site; the pages'
    own .html files, redirect stubs and 404.html are deliberately not in it —
    none is a thing the site's own links may point at. `isAsset` says whether an
    import of a file gives its address. */
export function auditLinks(
  rendered: readonly RenderedPage[],
  table: RouteTable,
  served: ReadonlySet<string>,
  isAsset: (file: string) => boolean,
): void {
  const pages = rendered.map((page) => ({ ...page, html: elementsOf(page.html) }));
  const failures: string[] = [];
  const idsByRoute = new Map<string, Set<string>>();
  const ids = pages.map((page) => {
    const own = pageIds(page, failures);
    if (table.routes.has(page.route)) idsByRoute.set(page.route, own);
    return own;
  });

  pages.forEach((page, i) => {
    for (const [, href = ''] of page.html.matchAll(HREF_RE)) {
      checkHref(page, unescapeAttr(href), table, served, idsByRoute, ids[i]!, failures);
    }
    checkOtherUrls(page, table, served, failures);
    checkIslandProps(page, table, served, isAsset, failures);
  });

  if (failures.length > 0) {
    throw new Error(`[compose] broken page references:\n  ${failures.join('\n  ')}`);
  }
}
