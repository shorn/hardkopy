/* Assembles the one output dir: bundled packs, rendered pages, the site's
   images, public/ verbatim — and the derived documents: sitemap.xml from the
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
import { createReadStream, existsSync } from 'node:fs';
import { copyFile, mkdir, readdir, realpath, rm, stat, writeFile } from 'node:fs/promises';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { normalizePath } from 'vite';
import type { Feed, FeedEntry } from '#hardkopy/declaration/feed.ts';
import { fullAddress } from '#hardkopy/internal/address.ts';
import { IMAGE_URL_PREFIX, type ImageCollection } from '#hardkopy/internal/image-modules.ts';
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
  /** Every image that a loaded module imports, shown on a page or not. */
  images: ImageCollection;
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
    what ships verbatim. Sorted so failure lists read stably run to run. A link
    counts as what it points to, because that is what gets copied. A copied link
    would lead whatever is written to its path later out of the site, to the
    author's own file. */
async function servedPaths(dir: string, skip?: string): Promise<string[]> {
  const paths: string[] = [];
  const walk = async (folder: string, above: readonly string[]): Promise<void> => {
    const real = await realpath(join(dir, folder));
    if (above.includes(real)) {
      throw new Error(
        `[compose] ${basename(dir)}${folder} is a link to a folder that it is in itself, so there is no end to what is in it`,
      );
    }
    for (const entry of await readdir(join(dir, folder), { withFileTypes: true })) {
      const path = `${folder}/${entry.name}`;
      if (skip !== undefined && path.startsWith(skip)) continue;
      const target = entry.isSymbolicLink()
        ? await stat(join(dir, path)).catch(() => undefined)
        : entry;
      if (target?.isDirectory()) await walk(path, [...above, real]);
      else if (target?.isFile()) paths.push(path);
    }
  };
  if (existsSync(dir)) await walk('', []);
  return paths.sort();
}

/** A file that the artifact will have. */
interface OwnedFile {
  /** Its path inside the site (internal/address.ts). */
  path: string;
  /** What puts it there, as a message names it. */
  owner: string;
}

/** One that is copied as it is. */
interface VerbatimFile extends OwnedFile {
  source: string;
}

/** The bundle without its internal `.vite/` manifest, and public/ as committed.
    public/ is optional: an empty escape hatch needs no directory — the article
    site's state once the OG image moved into the image pipeline. */
async function verbatimFiles({ root, bundleDir }: ComposeInputs): Promise<VerbatimFile[]> {
  const filesIn = async (dir: string, ownerOf: (path: string) => string, skip?: string) =>
    (await servedPaths(dir, skip)).map((path) => ({
      path,
      owner: ownerOf(path),
      source: join(dir, path),
    }));
  return [
    ...(await filesIn(bundleDir, () => 'a pack', '/.vite/')),
    ...(await filesIn(resolve(root, 'public'), (path) => `public${path}`)),
  ];
}

/** The collected images whose address is in something that the site will have. A
    module that is loaded and not shown has the others, such as a draft that the
    blog's list leaves out, and to publish those would give the draft away. An
    address is told by its hash, because a page can escape the rest of it.

    The site's own code can write an address to a file in public/ while the site is
    being built, such as to a list of its pages. So `files` are read as well, but
    only if there is an image that isn't on any page. */
async function shownImages(
  { pages, notFound, images }: ComposeInputs,
  documents: readonly DerivedDocument[],
  files: readonly VerbatimFile[],
): Promise<ImageCollection> {
  const hashOf = (path: string): string => path.slice(path.lastIndexOf('-'), path.lastIndexOf('.'));
  const unseen = new Set([...images.keys()].map(hashOf));
  const look = (text: string): void => {
    for (const [hash] of text.matchAll(/-[0-9a-f]{8}/g)) unseen.delete(hash);
  };
  for (const { html } of pages) look(html);
  if (notFound !== null) look(notFound.html);
  for (const { content } of documents) look(content);
  // several at a time, which all take the next file from the same list
  const unread = files.values();
  const readOn = async (): Promise<void> => {
    for (const { source } of unread) {
      if (unseen.size === 0) return;
      // in parts, because a file can have more in it than a string can
      let end = '';
      for await (const part of createReadStream(source, 'latin1')) {
        const text = `${end}${part}`;
        look(text);
        end = text.slice(-8);
      }
    }
  };
  await Promise.all(Array.from({ length: 16 }, readOn));
  return new Map([...images].filter(([path]) => !unseen.has(hashOf(path))));
}

/** The files behind the site's page URLs. None of them is a URL itself, so the
    audit doesn't get them, and refuses links to them. */
const pageFiles = ({ pages, notFound, routes }: ComposeInputs): OwnedFile[] => [
  ...pages.map((page) => ({ path: `/${page.outFile}`, owner: `the page ${page.route}` })),
  ...(notFound === null ? [] : [{ path: `/${notFound.outFile}`, owner: 'the notFound page' }]),
  ...routes.redirects.map(({ from }) => ({
    path: `/${routeToOutFile(from)}`,
    owner: `the redirect from ${from}`,
  })),
];

/** Refuses two files at one path, because the second would replace the first
    and nothing would say so. A file is also refused where another one needs a
    folder, because the build would stop there with half of the site written. */
function checkOwners(files: readonly OwnedFile[], siteLabel: string): void {
  const ownerByPath = new Map<string, string>();
  const clashes: string[] = [];
  for (const { path, owner } of files) {
    const other = ownerByPath.get(path);
    if (other !== undefined) clashes.push(`${siteLabel}${path}: ${other} and ${owner}`);
    ownerByPath.set(path, owner);
  }
  for (const { path, owner } of files) {
    for (let folder = dirname(path); folder !== '/'; folder = dirname(folder)) {
      const file = ownerByPath.get(folder);
      if (file !== undefined) clashes.push(`${siteLabel}${folder}: ${file} and a folder for ${owner}`);
    }
  }
  if (clashes.length > 0) {
    throw new Error(
      `[compose] two things want to be the same file — drop one of them:\n  ${clashes.join('\n  ')}`,
    );
  }
}

/** The byte-identical layer. No transform exists between source and artifact,
    which is what keeps a gif byte-identical. */
async function copyVerbatim(files: readonly VerbatimFile[], siteDir: string): Promise<void> {
  const folders = new Set(files.map(({ path }) => dirname(path)));
  await Promise.all([...folders].map((folder) => mkdir(join(siteDir, folder), { recursive: true })));
  await Promise.all(files.map(({ path, source }) => copyFile(source, join(siteDir, path))));
}

/** The accounting of the images that pages show, and of the ones that none does. */
function reportImages(
  { root, images: collected }: ComposeInputs,
  images: ImageCollection,
  siteLabel: string,
): void {
  if (images.size > 0) console.log(`  images: ${images.size} -> ${siteLabel}${IMAGE_URL_PREFIX}`);
  for (const [path, { source, isInline }] of collected) {
    if (images.has(path) || isInline) continue;
    console.log(`  not published, because nothing on the site shows it: ${normalizePath(relative(root, source))}`);
  }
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
interface DerivedDocument extends OwnedFile {
  content: string;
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
  const files = await verbatimFiles(inputs);
  const images = await shownImages(inputs, documents, files);
  for (const [path, { source }] of images) {
    files.push({ path, source, owner: normalizePath(relative(root, source)) });
  }
  const served = [...files, ...documents];
  checkOwners([...served, ...pageFiles(inputs)], siteLabel);
  auditLinks(
    [...pages, ...(notFound === null ? [] : [notFound])],
    routes,
    new Set(served.map(({ path }) => path)),
    inputs.isAsset,
  );

  await rm(siteDir, { recursive: true, force: true });
  await mkdir(siteDir, { recursive: true });
  await copyVerbatim(files, siteDir);
  reportImages(inputs, images, siteLabel);
  await writePages(inputs, siteLabel);
  await writeRedirectStubs(inputs, siteLabel);
  await writeDerivedDocuments(documents, siteDir, siteLabel);
}
