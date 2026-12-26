/* Assembles the one output dir: bundled packs, rendered pages, the images they
   show, public/ verbatim — and the derived documents: sitemap.xml from the
   routes and an Atom document per declared feed when the build carries a
   canonical base, robots.txt from declared content. The bundler's `.vite/`
   manifest is filtered out — it was internal to the bundle phase and would
   otherwise ship.

   Everything that can refuse the site does so before anything is written, so a
   refused build leaves the last good site in place. That includes auditing every
   page's emitted links against everything compose is about to serve
   (internal/link-audit.ts): compose is the one point that holds all the rendered
   HTML and the whole served-file set at once, so it is where the last unchecked
   reference class dies.

   The accounting it prints as it goes (route -> file -> what that page ships)
   is how the build answers "what did my declaration become". Without it the
   only answer is reading the output tree, which is exactly the inspection the
   design is trying to make unnecessary. */
import { existsSync } from 'node:fs';
import { copyFile, cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { normalizePath } from 'vite';
import type { Feed, FeedEntry } from '#hardkopy/declaration/feed.ts';
import { fullAddress } from '#hardkopy/internal/address.ts';
import { IMAGE_URL_PREFIX } from '#hardkopy/internal/image-modules.ts';
import { auditLinks } from '#hardkopy/internal/link-audit.ts';
import {
  feedPath,
  nearestRoute,
  redirectStubHtml,
  routeToOutFile,
  type RouteTable,
} from '#hardkopy/internal/routes.ts';
import type { RenderedPage } from '#hardkopy/internal/prerender.tsx';

/** Everything the compose phase consumes, gathered by build(). */
export interface ComposeInputs {
  pages: RenderedPage[];
  notFound: RenderedPage | null;
  /** Absolute root of the consumer-project; public/ lives under it (rules.md
      layout). */
  root: string;
  bundleDir: string;
  siteDir: string;
  /** Every image that a loaded module imports, shown on a page or not: path
      inside the site -> absolute source file (internal/image-modules.ts). */
  images: ReadonlyMap<string, string>;
  /** Whether an import of a file gives its address, which Vite decides by the
      name (`config.assetsInclude`). */
  isAsset: (file: string) => boolean;
  canonicalBase: string | undefined;
  /** robots.txt content (BuildOptions.robots — the reference). */
  robots: string | undefined;
  feeds: readonly Feed[];
  routes: RouteTable<unknown>;
}

const XML_ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  "'": '&apos;',
  '"': '&quot;',
};

/** The entity escaping the protocol requires inside loc — URL parsing leaves
    `&` and `'` un-encoded, so a route can carry them into the XML. */
const xmlEscape = (value: string): string =>
  value.replace(/[&<>'"]/g, (c) => XML_ENTITIES[c] ?? c);

/** sitemap.xml per the sitemaps.org protocol: one loc-only url per declared
    route, in declaration order. Routes, not the .html files they become — loc
    is the page's URL, and a page's file name is not a URL (routeOfPageFile,
    internal/routes.ts). Redirect stubs and the notFound page are not
    routes and never appear. lastmod and friends would need facts Hardkopy
    does not hold — metadata is opaque (decisions.md) — so a page-level
    field waits for a demand. */
function sitemapXml(routes: string[], canonicalBase: string): string {
  const locs = routes.map(
    (route) => `<url><loc>${xmlEscape(fullAddress(route, canonicalBase))}</loc></url>`,
  );
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...locs,
    '</urlset>',
    '',
  ].join('\n');
}

/** A robots directive line is case-insensitive (robotstxt.org), so the
    refusal below matches any spelling of `Sitemap:`. */
const SITEMAP_LINE = /^\s*sitemap\s*:/im;

/** robots.txt from declared content: the content verbatim (trailing newline
    ensured) plus the one derived fact — the absolute Sitemap: line — when the
    build carries a canonical base. The consumer-project never writes that line
    itself: the URL is canonicalBase's, and sitemap.xml exists only with it. */
function robotsTxt(content: string, canonicalBase: string | undefined): string {
  if (content.trim() === '') {
    throw new Error('[compose] robots content is empty — omit the option instead');
  }
  if (SITEMAP_LINE.test(content)) {
    throw new Error(
      '[compose] robots content carries a Sitemap: line — it is derived: appended when canonicalBase is present',
    );
  }
  const body = content.endsWith('\n') ? content : `${content}\n`;
  return canonicalBase === undefined
    ? body
    : `${body}\nSitemap: ${fullAddress('/sitemap.xml', canonicalBase)}\n`;
}

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const RFC3339 = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;

/** Atom timestamps are RFC 3339; a date-only value is emitted as UTC
    midnight. Anything else is fatal naming feed, entry and field. */
function atomDate(feed: Feed, entry: FeedEntry, field: string, value: string): string {
  if (DATE_ONLY.test(value)) return `${value}T00:00:00Z`;
  if (RFC3339.test(value)) return value;
  throw new Error(
    `[compose] feed ${feed.path}: entry "${entry.title}" ${field} is not a date: ${value} — YYYY-MM-DD or RFC 3339`,
  );
}

/** An entry's link as a full address: a route gets the site's address in
    front, and an address of its own stays as it is. */
const entryAddress = (link: string, canonicalBase: string): string =>
  link.startsWith('/') ? fullAddress(link, canonicalBase) : new URL(link, canonicalBase).href;

/** One Atom entry's rows. The first refusal is Hardkopy's — a feed link is a
    page reference, and a dead one poisons every subscriber — and the other
    two are RFC 4287's own requirements, surfaced with the fix: an entry has
    an id (defaulted from its link), and carries content or an alternate
    link. */
function atomEntry(
  feed: Feed,
  entry: FeedEntry,
  canonicalBase: string,
  routes: ReadonlySet<string>,
): string[] {
  if (entry.link !== undefined && entry.link.startsWith('/') && !routes.has(entry.link)) {
    throw new Error(
      `[compose] feed ${feed.path}: entry "${entry.title}" links ${entry.link}, which is not a declared route${nearestRoute(entry.link, routes)}`,
    );
  }
  const link = entry.link === undefined ? null : entryAddress(entry.link, canonicalBase);
  const id = entry.id ?? link;
  if (id === null) {
    throw new Error(
      `[compose] feed ${feed.path}: entry "${entry.title}" has no link and no id — give it one (the id defaults to the resolved link)`,
    );
  }
  if (link === null && entry.content === undefined) {
    throw new Error(
      `[compose] feed ${feed.path}: entry "${entry.title}" has neither link nor content — an entry is a page reference or its own announcement`,
    );
  }
  return [
    '<entry>',
    `<title>${xmlEscape(entry.title)}</title>`,
    `<id>${xmlEscape(id)}</id>`,
    ...(link === null ? [] : [`<link rel="alternate" href="${xmlEscape(link)}"/>`]),
    ...(entry.published === undefined
      ? []
      : [`<published>${atomDate(feed, entry, 'published', entry.published)}</published>`]),
    `<updated>${atomDate(feed, entry, 'updated', entry.updated)}</updated>`,
    ...(entry.summary === undefined ? [] : [`<summary>${xmlEscape(entry.summary)}</summary>`]),
    ...(entry.content === undefined ? [] : [`<content>${xmlEscape(entry.content)}</content>`]),
    '</entry>',
  ];
}

/** One Atom document (RFC 4287) from one declared feed. Same stance as
    sitemap.xml above: Hardkopy holds no metadata, so every fact arrives as
    FeedEntry data the consumer-project mapped itself. Deterministic — the feed's
    updated is its newest entry's, never the build clock. */
function atomXml(feed: Feed, canonicalBase: string, routes: ReadonlySet<string>): string {
  if (feed.entries.length === 0) {
    throw new Error(
      `[compose] feed ${feed.path} has no entries — the feed's updated is its newest entry's`,
    );
  }
  const feedUrl = fullAddress(feedPath(feed), canonicalBase);
  const updated = feed.entries
    .map((entry) => atomDate(feed, entry, 'updated', entry.updated))
    .reduce((a, b) => (new Date(a).getTime() >= new Date(b).getTime() ? a : b));
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<feed xmlns="http://www.w3.org/2005/Atom">',
    `<title>${xmlEscape(feed.title)}</title>`,
    `<id>${xmlEscape(feedUrl)}</id>`,
    `<link rel="self" href="${xmlEscape(feedUrl)}"/>`,
    `<link rel="alternate" href="${xmlEscape(fullAddress('/', canonicalBase))}"/>`,
    `<updated>${updated}</updated>`,
    `<author><name>${xmlEscape(feed.author)}</name></author>`,
    ...feed.entries.flatMap((entry) => atomEntry(feed, entry, canonicalBase, routes)),
    '</feed>',
    '',
  ].join('\n');
}

/** Every file under a dir as sorted '/'-rooted paths — the audit's picture of
    what ships verbatim. Sorted so failure lists read stably run to run. */
async function servedPaths(dir: string, skip?: string): Promise<string[]> {
  if (!existsSync(dir)) return [];
  const entries = await readdir(dir, { recursive: true, withFileTypes: true });
  return entries
    .filter((e) => e.isFile())
    .map((e) => `/${normalizePath(relative(dir, join(e.parentPath, e.name)))}`)
    .filter((p) => skip === undefined || !p.startsWith(skip))
    .sort();
}

/** The collected images that the site shows: the ones whose hash is somewhere in
    what is about to be written. The others came from a module that something
    imports and no page renders, such as a draft that the blog's list leaves out,
    and publishing them would give the draft away.
    The hash and not the whole URL, because a page can escape the rest of it. */
async function shownImages(
  { pages, notFound, bundleDir, images }: ComposeInputs,
  documents: readonly DerivedDocument[],
): Promise<Map<string, string>> {
  const bundled = (await servedPaths(bundleDir, '/.vite/')).filter((p) => /\.(?:js|css)$/.test(p));
  const written = [
    ...pages.map((page) => page.html),
    notFound?.html ?? '',
    ...documents.map((document) => document.content),
    ...(await Promise.all(bundled.map((p) => readFile(join(bundleDir, p), 'utf8')))),
  ];
  const isShown = (path: string): boolean => {
    const hash = path.slice(path.lastIndexOf('-'), path.lastIndexOf('.'));
    return written.some((text) => text.includes(hash));
  };
  return new Map([...images].filter(([path]) => isShown(path)));
}

/** A file that the artifact will have: its path inside the site, and what puts
    it there, as a message names it. */
type OwnedFile = readonly [path: string, owner: string];

/** Everything the artifact serves beside the routes, each at its own path
    inside the site (internal/address.ts): the bundle, public/, the images, and
    the derived documents. The pages' own .html files, redirect stubs and
    404.html are deliberately absent — none of them is a URL, and the audit
    refuses links to all three. */
async function servedFiles(
  { root, bundleDir }: ComposeInputs,
  images: ReadonlyMap<string, string>,
  documents: readonly DerivedDocument[],
): Promise<OwnedFile[]> {
  return [
    ...(await servedPaths(bundleDir, '/.vite/')).map((path): OwnedFile => [path, 'a pack']),
    ...(await servedPaths(resolve(root, 'public'))).map((path): OwnedFile => [path, `public${path}`]),
    ...[...images].map(([path, source]): OwnedFile => [path, normalizePath(relative(root, source))]),
    ...documents.map(({ path, owner }): OwnedFile => [path, owner]),
  ];
}

/** The files behind the site's page URLs, the ones servedFiles leaves out. */
const pageFiles = ({ pages, notFound, routes }: ComposeInputs): OwnedFile[] => [
  ...pages.map((page): OwnedFile => [`/${page.outFile}`, `the page ${page.route}`]),
  ...(notFound === null ? [] : [[`/${notFound.outFile}`, 'the notFound page'] as const]),
  ...routes.redirects.map(
    ({ from }): OwnedFile => [`/${routeToOutFile(from)}`, `the redirect from ${from}`],
  ),
];

/** Refuses two files at one path, because the second would replace the first
    and nothing would say so. */
function checkOwners(files: readonly OwnedFile[], siteLabel: string): void {
  const ownerByPath = new Map<string, string>();
  const clashes: string[] = [];
  for (const [path, owner] of files) {
    const other = ownerByPath.get(path);
    if (other !== undefined) clashes.push(`${siteLabel}${path}: ${other} and ${owner}`);
    ownerByPath.set(path, owner);
  }
  if (clashes.length > 0) {
    throw new Error(
      `[compose] two things want to be the same file — drop one of them:\n  ${clashes.join('\n  ')}`,
    );
  }
}

/** The byte-identical layer: the bundle without its internal `.vite/`
    manifest, public/ as committed, and each image at its URL. */
async function copyVerbatim(
  { root, bundleDir, siteDir }: ComposeInputs,
  images: ReadonlyMap<string, string>,
  siteLabel: string,
): Promise<void> {
  await cp(bundleDir, siteDir, {
    recursive: true,
    filter: (src) => basename(src) !== '.vite',
  });
  // public/ is optional: an empty escape hatch needs no directory — the
  // article site's state once the OG image moved into the image pipeline.
  if (existsSync(resolve(root, 'public'))) {
    await cp(resolve(root, 'public'), siteDir, { recursive: true });
  }
  // Each image at its URL — a byte copy: no transform exists between source
  // and artifact, which is what keeps a gif byte-identical.
  for (const [urlPath, source] of images) {
    const dest = join(siteDir, urlPath);
    await mkdir(dirname(dest), { recursive: true });
    await copyFile(source, dest);
  }
  if (images.size > 0) console.log(`  images: ${images.size} -> ${siteLabel}${IMAGE_URL_PREFIX}`);
}

/** Each page's HTML at its outFile, with the accounting line that answers
    "what did my declaration become". */
async function writePages(
  { pages, notFound, siteDir }: ComposeInputs,
  siteLabel: string,
): Promise<void> {
  const writePage = async (page: RenderedPage, note = ''): Promise<void> => {
    const file = join(siteDir, page.outFile);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, page.html, 'utf8');
    const js = page.assets.scripts.length;
    const css = page.assets.stylesheets.length;
    console.log(
      `  ${page.route.padEnd(24)} -> ${siteLabel}/${page.outFile}${note}${js || css ? `   (js: ${js}, css: ${css})` : ''}`,
    );
  };
  for (const page of pages) await writePage(page);
  if (notFound !== null) await writePage(notFound, ' (notFound)');
}

async function writeRedirectStubs(
  { siteDir, canonicalBase, routes }: ComposeInputs,
  siteLabel: string,
): Promise<void> {
  for (const { from, to } of routes.redirects) {
    const outFile = routeToOutFile(from);
    const file = join(siteDir, outFile);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, redirectStubHtml(to, canonicalBase), 'utf8');
    console.log(`  ${from.padEnd(24)} -> ${siteLabel}/${outFile}   (redirect -> ${to})`);
  }
}

/** A file that the build works out from the site's declarations. */
interface DerivedDocument {
  /** Its path inside the site. */
  path: string;
  content: string;
  /** What asked for it, as a message names it. */
  owner: string;
  /** Its line in the accounting, up to the arrow, and anything after the path. */
  summary: string;
  note?: string;
}

/** The derived documents: sitemap.xml when the build carries a canonical
    base, robots.txt from declared content, an Atom document per declared
    feed. */
function derivedDocuments({
  pages,
  canonicalBase,
  robots,
  feeds,
  routes,
}: ComposeInputs): DerivedDocument[] {
  const documents: DerivedDocument[] = [];
  if (canonicalBase !== undefined) {
    const routeList = pages.map((page) => page.route);
    documents.push({
      path: '/sitemap.xml',
      content: sitemapXml(routeList, canonicalBase),
      owner: 'the one that the build makes from canonicalBase',
      summary: `sitemap.xml: ${routeList.length} urls`,
    });
  }
  if (robots !== undefined) {
    documents.push({
      path: '/robots.txt',
      content: robotsTxt(robots, canonicalBase),
      owner: 'the robots option',
      summary: 'robots.txt',
      ...(canonicalBase === undefined ? {} : { note: ' (+ Sitemap line)' }),
    });
  }
  for (const feed of feeds) {
    if (canonicalBase === undefined) {
      throw new Error(
        '[compose] feeds are declared but canonicalBase is not — Atom links must be absolute; pass it in BuildOptions',
      );
    }
    documents.push({
      path: feedPath(feed),
      content: atomXml(feed, canonicalBase, routes.routes),
      owner: `the feed "${feed.title}"`,
      summary: `${feed.path}: ${feed.entries.length} entries`,
    });
  }
  return documents;
}

async function writeDerivedDocuments(
  documents: readonly DerivedDocument[],
  siteDir: string,
  siteLabel: string,
): Promise<void> {
  for (const { path, content, summary, note = '' } of documents) {
    const file = join(siteDir, path);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, content, 'utf8');
    console.log(`  ${summary} -> ${siteLabel}${path}${note}`);
  }
}

export async function compose(inputs: ComposeInputs): Promise<void> {
  const { pages, notFound, root, siteDir, routes } = inputs;
  // The accounting names the output dir as the consumer-project sees it, not as an
  // absolute path (names that surface in output are the declared names).
  const siteLabel = relative(root, siteDir).replaceAll('\\', '/');

  const documents = derivedDocuments(inputs);
  const images = await shownImages(inputs, documents);
  const served = await servedFiles(inputs, images, documents);
  checkOwners([...served, ...pageFiles(inputs)], siteLabel);
  auditLinks(
    [...pages, ...(notFound === null ? [] : [notFound])],
    routes,
    new Set(served.map(([path]) => path)),
    inputs.isAsset,
  );

  await rm(siteDir, { recursive: true, force: true });
  await mkdir(siteDir, { recursive: true });
  await copyVerbatim(inputs, images, siteLabel);
  await writePages(inputs, siteLabel);
  await writeRedirectStubs(inputs, siteLabel);
  await writeDerivedDocuments(documents, siteDir, siteLabel);
}
