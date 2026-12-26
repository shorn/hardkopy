/* The route table: every page's resolved route, and the file → route mapping
   that makes a link to a source file a link to a page.

   Built once per compile (build) or per request (dev) right after the sitemap
   loads, because everything downstream consumes it: prerender renders its
   entries, md links and routeTo resolve through it, the compose audit checks
   emitted hrefs against it. Table validation spans build and dev, so its
   errors carry no phase prefix and name files and routes instead (the
   image-resolution precedent, lifecycle.md); the render-time resolvers
   run inside prerender and say so.

   A route is a path inside the site. A page's URL is the route with the site's
   prefix in front (internal/address.ts), and only the functions here that
   answer a link return one: hrefForFile, hrefForRooted and hrefForSrc.

   The render slot below is how resolution reaches code called mid-render (the
   md vocabulary's link wrapper, routeTo): renderToStaticMarkup is synchronous,
   so one module-level slot set around it cannot be observed half-set. Why not
   React context or a threaded parameter: decisions.md. */
import { existsSync, statSync } from 'node:fs';
import { basename, dirname, isAbsolute, join, posix, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizePath } from 'vite';
import type { Feed } from '#hardkopy/declaration/feed.ts';
import type { Page, Redirect, Sitemap } from '#hardkopy/declaration/sitemap.ts';
import {
  decodePath,
  encodePath,
  fullAddress,
  outsideSite,
  prefixOf,
  withoutPrefix,
} from '#hardkopy/internal/address.ts';

/** One page with its route resolved: declared, or derived from its dir. */
export interface RouteEntry<Metadata = unknown> {
  route: string;
  page: Page<Metadata>;
}

export interface RouteTable<Metadata = unknown> {
  /** Declaration order — the order pages render and sitemap.xml lists. */
  entries: readonly RouteEntry<Metadata>[];
  routes: ReadonlySet<string>;
  /** Root-relative posix path → route, keyed by each page's directory AND its
      src module file, so a link may name either. */
  byFile: ReadonlyMap<string, string>;
  redirects: readonly Redirect[];
  /** Redirect `from` paths — never valid link targets, refused by name. */
  redirectFroms: ReadonlyMap<string, string>;
  feedPaths: ReadonlySet<string>;
  /** Absolute root of the consumer-project, and its public/ dir, for rooted refs to
      verbatim files. */
  root: string;
  publicDir: string;
  /** The site's prefix (internal/address.ts). No other path in the table has it
      in front. */
  prefix: string;
}

/** '/' alone, or '/segment(/segment)*' — no trailing slash: a page has one
    URL, and its file is that URL with `.html` added (routeToOutFile). A dot
    is an ordinary character in a segment, never a file extension. */
const ROUTE_SHAPE = /^\/$|^\/[^\s/?#]+(?:\/[^\s/?#]+)*$/;

/** The file a route is emitted as — one mapping, used by prerender for pages
    and by compose for redirect stubs, so '/' means index.html to both. */
export const routeToOutFile = (route: string): string =>
  route === '/' ? 'index.html' : `${route.slice(1)}.html`;

/** The route whose emitted file a '/'-rooted path names, or undefined. A
    page's file name is not one of the site's URLs: no link may point at it,
    and neither dev nor preview answers it. */
export const routeOfPageFile = (path: string, routes: ReadonlySet<string>): string | undefined =>
  [...routes].find((route) => `/${routeToOutFile(route)}` === path);

/** Whether a ref carries a scheme (https:, mailto:, tel:) or is
    protocol-relative — external by definition, everywhere refs classify. */
export const isExternalRef = (ref: string): boolean =>
  /^[a-z][a-z0-9+.-]*:/i.test(ref) || ref.startsWith('//');

/** A ref split at its fragment: ['/route', '#frag'] or [ref, '']. */
export const splitFragment = (ref: string): [string, string] => {
  const at = ref.indexOf('#');
  return at === -1 ? [ref, ''] : [ref.slice(0, at), ref.slice(at)];
};

/** A page src's module identity as a root-relative posix path; `at` names the
    page (or the caller) in the refusals. */
function srcToRootRel(src: unknown, root: string, at: string): string {
  const url: unknown = (src as { url?: unknown } | undefined)?.url;
  if (typeof url !== 'string' || url === '') {
    throw new Error(
      `${at} has no src — every page module exports its identity: export const src = import.meta;`,
    );
  }
  let file: string;
  try {
    file = fileURLToPath(url);
  } catch {
    throw new Error(`${at}: src is not a file URL: ${url} — export const src = import.meta;`);
  }
  const rel = relative(root, file);
  // win32 relative() answers a cross-drive path absolutely, not with '..'
  if (rel.startsWith('..') || isAbsolute(rel)) {
    throw new Error(`${at}: module lies outside the consumer-project's root: ${file}`);
  }
  return normalizePath(rel);
}

const pageRootDir = (root: string, pageRoot: string): string => {
  let dir: string;
  try {
    dir = fileURLToPath(pageRoot);
  } catch {
    throw new Error(
      `pageRoot is not a file URL: ${pageRoot} — e.g. new URL('./article/', import.meta.url).href`,
    );
  }
  const rel = normalizePath(relative(root, dir));
  if (rel.startsWith('..')) {
    throw new Error(`pageRoot lies outside the consumer-project's root: ${dir}`);
  }
  if (!existsSync(dir) || !statSync(dir).isDirectory()) {
    throw new Error(`pageRoot is not a directory: ${dir}`);
  }
  return dir;
};

const derivedRoute = (root: string, pagesDir: string | null, dir: string, dirRel: string): string => {
  if (pagesDir === null) {
    throw new Error(
      `page ${dirRel}/ declares no route and the sitemap no pageRoot — declare one of them`,
    );
  }
  const below = relative(pagesDir, dir);
  // '' is pageRoot itself; normalizePath would turn it into '.'
  if (below === '') return '/';
  if (below.startsWith('..')) {
    throw new Error(
      `page ${dirRel}/ lies outside pageRoot and declares no route — a route only derives under pageRoot`,
    );
  }
  return `/${normalizePath(below)}`;
};

const checkRouteShape = (route: string, at: string): void => {
  const name = decodePath(route);
  if (!ROUTE_SHAPE.test(name)) {
    throw new Error(
      `${at}: ${route} is not a route — it has to be '/' or '/segments', with no space, ? or # in it and no slash at the end`,
    );
  }
  // its file would have the escapes in its name, and no address leads there
  if (name !== route) throw new Error(`${at}: ${route} has escapes in it — write it as ${name}`);
};

function checkRedirects(redirects: readonly Redirect[], routes: ReadonlySet<string>): void {
  const froms = new Set<string>();
  for (const { from, to } of redirects) {
    checkRouteShape(from, `redirect ${from} -> ${to}`);
    checkRouteShape(to, `redirect ${from} -> ${to}`);
    if (routes.has(from)) {
      throw new Error(
        `redirect from ${from} collides with the declared route ${from} — a redirect serves a retired URL, not a live one`,
      );
    }
    if (froms.has(from)) throw new Error(`redirect from ${from} is declared twice`);
    froms.add(from);
    if (!routes.has(to)) {
      throw new Error(
        `redirect ${from} -> ${to}: ${to} is not a declared route${nearestRoute(to, routes)}`,
      );
    }
  }
}

/** Where a feed is, as a path inside the site. A site can leave out the '/' at
    the start of the path that it declares. */
export function feedPath({ path, title }: Feed): string {
  const inSite = path.startsWith('/') ? path : `/${path}`;
  if (inSite.endsWith('/') || posix.normalize(inSite) !== inSite) {
    throw new Error(`the path of the feed "${title}" isn't one of a file: "${path}" — e.g. /blog.atom`);
  }
  return inSite;
}

/** Resolve and validate every page's route. Fatal here, not at render: a
    misdeclared sitemap should stop a build before any page renders, and give
    dev its overlay on the first request. */
export function buildRoutes<Metadata>(
  sitemap: Sitemap<Metadata>,
  root: string,
  prefix: string,
): RouteTable<Metadata> {
  const pagesDir = sitemap.pageRoot === undefined ? null : pageRootDir(root, sitemap.pageRoot);
  const entries: RouteEntry<Metadata>[] = [];
  const byFile = new Map<string, string>();
  const byDir = new Map<string, string>();
  const byRoute = new Map<string, string>();
  const byOutFile = new Map<string, string>();

  for (const [i, page] of sitemap.pages.entries()) {
    const at = page.route ?? `#${i}`;
    const fileRel = srcToRootRel(page.src, root, `page ${at}`);
    const file = resolve(root, fileRel);
    const dir = dirname(file);
    const dirRel = normalizePath(relative(root, dir));

    const claimed = byDir.get(dirRel);
    if (claimed !== undefined) {
      throw new Error(
        `two pages claim ${dirRel}/ — routes ${claimed} and ${at}; a directory is one page's identity`,
      );
    }

    const route = page.route ?? derivedRoute(root, pagesDir, dir, dirRel);
    // derived routes too: a directory name is not automatically a URL segment
    checkRouteShape(route, `page ${dirRel}/`);

    const holder = byRoute.get(route);
    if (holder !== undefined) {
      throw new Error(`routes collide: ${route} declared by ${holder}/ and ${dirRel}/`);
    }
    // distinct routes can still mean one file ('/' and '/index'), and the
    // notFound page owns 404.html; either way one page would silently
    // overwrite the other at compose
    const outFile = routeToOutFile(route);
    const emitter = byOutFile.get(outFile);
    if (emitter !== undefined) {
      throw new Error(`routes ${emitter} and ${route} both emit ${outFile} — pick one`);
    }
    if (sitemap.notFound !== undefined && outFile === '404.html') {
      throw new Error(
        `route ${route} emits 404.html, the notFound page's file — pick another route`,
      );
    }
    byOutFile.set(outFile, route);

    byDir.set(dirRel, route);
    byRoute.set(route, dirRel);
    byFile.set(dirRel, route);
    byFile.set(fileRel, route);
    entries.push({ route, page });
  }

  const routes = new Set(byRoute.keys());
  const redirects = sitemap.redirects ?? [];
  checkRedirects(redirects, routes);

  return {
    entries,
    routes,
    byFile,
    redirects,
    redirectFroms: new Map(redirects.map((r) => [r.from, r.to])),
    feedPaths: new Set((sitemap.feeds ?? []).map(feedPath)),
    root,
    publicDir: resolve(root, 'public'),
    prefix,
  };
}

/** What to write to get at a file that isn't a page's. `file` is its place in
    the project. */
export const adviceForFile = (file: string, prefix: string): string =>
  file.startsWith('public/')
    ? `its address on the site is ${prefix}${encodePath(file.slice('public'.length))}`
    : `put it in public/, and write the address it then has: ${prefix}/${encodePath(basename(file))}`;

/* ---- the leaf-first hint ----------------------------------------------- */

const leafOf = (path: string): string => path.split('/').filter(Boolean).at(-1) ?? '/';

function editDistance(a: string, b: string): number {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let diag = row[0]!;
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const next = Math.min(
        row[j]! + 1,
        row[j - 1]! + 1,
        diag + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
      diag = row[j]!;
      row[j] = next;
    }
  }
  return row[b.length]!;
}

/** ' — did you mean …?' for a missed route, or ''. A path that names a page's
    own file is answered with that page, and with why it missed. Otherwise
    leaf-first: a route sharing the missed path's last segment at any nesting
    beats string distance over whole paths — the dominant miss once a site
    nests is the right leaf at the wrong level.
    `path` is a path inside the site. The hint puts `prefix` in front of every
    path it names, because an author who mistyped a link has to write the whole
    URL. One who mistyped a route in a declaration doesn't, so that caller
    passes no prefix. */
export function nearestRoute(path: string, routes: ReadonlySet<string>, prefix = ''): string {
  const ofFile = routeOfPageFile(path, routes);
  if (ofFile !== undefined) {
    return ` — did you mean ${prefix}${ofFile}? ${prefix}${path} is that page's file, not its URL`;
  }
  const leaf = leafOf(path);
  const sameLeaf = [...routes].filter((r) => leafOf(r) === leaf && r !== path);
  if (sameLeaf.length > 0) {
    return ` — did you mean ${sameLeaf.map((r) => `${prefix}${r}`).join(' or ')}?`;
  }
  let best: string | null = null;
  let bestDistance = 3; // a leaf more than two edits away is not a typo
  for (const route of routes) {
    const d = editDistance(leaf, leafOf(route));
    if (d < bestDistance) {
      best = route;
      bestDistance = d;
    }
  }
  return best === null ? '' : ` — did you mean ${prefix}${best}?`;
}

/** ' — did you mean "x"?' for a missed name (an id, a file) among candidates,
    or '' when nothing is within typo distance. */
export function nearestName(name: string, candidates: Iterable<string>): string {
  let best: string | null = null;
  let bestDistance = 3;
  for (const candidate of candidates) {
    const d = editDistance(name, candidate);
    if (d > 0 && d < bestDistance) {
      best = candidate;
      bestDistance = d;
    }
  }
  return best === null ? '' : ` — did you mean "${best}"?`;
}

/* ---- the render slot ---------------------------------------------------- */

let current: RouteTable | null = null;

/** Run one render with the table reachable from anything the render calls. */
export function withRouteTable<T>(table: RouteTable<unknown>, render: () => T): T {
  current = table;
  try {
    return render();
  } finally {
    current = null;
  }
}

function currentTable(what: string): RouteTable {
  if (current === null) {
    throw new Error(
      `${what}: a page only has an address while a page is being rendered — do this in a component or in the shell, not at the top of a file`,
    );
  }
  return current;
}

/** A root-relative file or directory path to the URL of the page that
    claims it. `context` names the reference as the author wrote it. */
export function hrefForFile(rootRel: string, context: string): string {
  const table = currentTable(context);
  const key = rootRel.replace(/\/$/, '');
  const route = table.byFile.get(key);
  if (route !== undefined) return `${table.prefix}${route}`;
  const isFile = statSync(join(table.root, key), { throwIfNoEntry: false })?.isFile() ?? false;
  // such as a PDF, and not a file that a page is made of
  if (isFile && !/\.(?:[cm]?[jt]sx?|md)$/i.test(key)) {
    throw new Error(
      `[prerender] ${context}: ${key} is a file and not a page — ${adviceForFile(key, table.prefix)}`,
    );
  }
  const dirRoute = isFile ? table.byFile.get(normalizePath(dirname(key))) : undefined;
  const hint = dirRoute === undefined ? '' : ` — link its folder, which is the page at ${dirRoute}`;
  throw new Error(`[prerender] ${context}: ${key} is not in the sitemap's list of pages${hint}`);
}

/** A '/'-rooted href to itself, when it names something the artifact will
    serve: a route, a feed, a bundler asset (under '/assets/' — Vite's default
    build.assetsDir, vite 8.4.6; the exact hashed name is checked at
    compose), a public/ file, or sitemap.xml. A query string is not part of
    the route; a redirect `from` is refused by name; anything else is a miss
    with the nearest route. A typed href is never changed, so one that lacks the
    site's prefix is refused too. */
export function hrefForRooted(href: string, context: string): string {
  const table = currentTable(context);
  const { prefix, routes } = table;
  const at = href.indexOf('?');
  const clean = at === -1 ? href : href.slice(0, at);
  const inSite = withoutPrefix(clean, prefix);
  if (inSite === undefined) {
    throw new Error(`[prerender] ${context}: ${clean} ${outsideSite(clean, prefix)}`);
  }
  const path = decodePath(inSite);
  if (routes.has(path)) return href;
  const redirectTo = table.redirectFroms.get(path);
  if (redirectTo !== undefined) {
    throw new Error(
      `[prerender] ${context}: ${prefix}${path} is a redirect, not a route — link its target ${prefix}${redirectTo} directly`,
    );
  }
  if (table.feedPaths.has(path) || path === '/sitemap.xml') return href;
  if (path.startsWith('/assets/')) return href;
  if (existsSync(join(table.publicDir, path))) return href;
  throw new Error(
    `[prerender] ${context}: ${prefix}${path} is not a declared route${nearestRoute(path, routes, prefix)}`,
  );
}

/** The URL of the page whose module identity this is — routeTo's engine. */
export function hrefForSrc(src: ImportMeta, context: string): string {
  const table = currentTable(context);
  return hrefForFile(srcToRootRel(src, table.root, `[prerender] ${context}`), context);
}

/* ---- the redirect stub -------------------------------------------------- */

const HTML_ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
};

/** Text/attribute escaping for the HTML Hardkopy itself emits — the redirect
    stub below, dev's 404 diagnostic (internal/dev-server.ts). */
export const htmlEscape = (value: string): string =>
  value.replace(/[&<>"]/g, (c) => HTML_ENTITIES[c] ?? c);

/** The emitted redirect page: a meta refresh inside an ordinary page, so it
    is served like any other page; noindex so the stub never outranks its
    target, a canonical when the build knows the absolute base, and a plain
    link for anything that refreshes nothing.
    `to` is a route. The target is written twice, and nothing checks either
    copy: the link audit reads pages, and a stub isn't one. */
export function redirectStubHtml(to: string, canonicalBase: string | undefined): string {
  const target = htmlEscape(`${prefixOf(canonicalBase)}${to}`);
  const canonical =
    canonicalBase === undefined
      ? ''
      : `<link rel="canonical" href="${htmlEscape(fullAddress(to, canonicalBase))}">\n`;
  return (
    '<!doctype html>\n' +
    '<html lang="en"><head><meta charset="utf-8">\n' +
    '<title>Moved</title>\n' +
    '<meta name="robots" content="noindex">\n' +
    `<meta http-equiv="refresh" content="0;url=${target}">\n` +
    canonical +
    `</head><body><p>Moved to <a href="${target}">${target}</a>.</p></body></html>\n`
  );
}
