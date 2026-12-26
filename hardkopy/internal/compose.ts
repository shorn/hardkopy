/* Assembles the one output dir: bundled packs, rendered pages, collected
   images, public/ verbatim — and the derived documents: sitemap.xml from the
   routes and an Atom document per declared feed when the build carries a
   canonical base, robots.txt from declared content. The bundler's `.vite/`
   manifest is filtered out — it was internal to the bundle phase and would
   otherwise ship.

   Before anything is written, every page's emitted links are audited against
   everything compose is about to serve (internal/link-audit.ts): compose is
   the one point that holds all the rendered HTML and the whole served-file
   set at once, so it is where the last unchecked reference class dies.

   The accounting it prints as it goes (route -> file -> what that page ships)
   is how the build answers "what did my declaration become". Without it the
   only answer is reading the output tree, which is exactly the inspection the
   design is trying to make unnecessary. */
import { existsSync } from 'node:fs';
import { copyFile, cp, mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { normalizePath } from 'vite';
import type { Feed, FeedEntry } from '#hardkopy/declaration/feed.ts';
import { fullAddress } from '#hardkopy/internal/address.ts';
import { IMAGE_URL_PREFIX } from '#hardkopy/internal/image-modules.ts';
import { auditLinks } from '#hardkopy/internal/link-audit.ts';
import {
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
  /** Path inside the site -> absolute source file (internal/image-modules.ts). */
  images: ReadonlyMap<string, string>;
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
  const feedUrl = fullAddress(feed.path, canonicalBase);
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

/** Everything the artifact serves beside the routes, each at its own path
    inside the site (internal/address.ts): the bundle, public/, collected
    images, feeds, and sitemap.xml when it will exist. The pages' own .html
    files, redirect stubs and 404.html are deliberately absent — none of them is
    a URL, and the audit refuses links to all three. */
async function servedFileSet({
  root,
  bundleDir,
  images,
  canonicalBase,
  robots,
  feeds,
}: ComposeInputs): Promise<Set<string>> {
  return new Set([
    ...(await servedPaths(bundleDir, '/.vite/')),
    ...(await servedPaths(resolve(root, 'public'))),
    ...images.keys(),
    ...feeds.map((feed) => feed.path),
    ...(canonicalBase === undefined ? [] : ['/sitemap.xml']),
    ...(robots === undefined ? [] : ['/robots.txt']),
  ]);
}

/** The byte-identical layer: the bundle without its internal `.vite/`
    manifest, public/ as committed, and each collected image at its URL. */
async function copyVerbatim(
  { root, bundleDir, siteDir, images }: ComposeInputs,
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
  // Each collected image at its URL — a byte copy: no transform exists
  // between source and artifact, which is what keeps a gif byte-identical.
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

/** Redirect stubs, each refused rather than overwriting anything else the
    artifact carries — pages, 404.html, and the whole served set (bundle,
    public/, images, feeds, derived documents), written yet or not. */
async function writeRedirectStubs(
  { pages, notFound, siteDir, canonicalBase, routes }: ComposeInputs,
  served: ReadonlySet<string>,
  siteLabel: string,
): Promise<void> {
  const written = new Set([
    ...[...served].map((p) => p.slice(1)),
    ...pages.map((page) => page.outFile),
  ]);
  if (notFound !== null) written.add(notFound.outFile);
  for (const { from, to } of routes.redirects) {
    const outFile = routeToOutFile(from);
    if (written.has(outFile)) {
      throw new Error(`[compose] redirect ${from} would overwrite ${siteLabel}/${outFile}`);
    }
    written.add(outFile);
    const file = join(siteDir, outFile);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, redirectStubHtml(to, canonicalBase), 'utf8');
    console.log(`  ${from.padEnd(24)} -> ${siteLabel}/${outFile}   (redirect -> ${to})`);
  }
}

/** The derived documents: sitemap.xml when the build carries a canonical
    base, robots.txt from declared content, an Atom document per declared
    feed. */
async function writeDerivedDocuments(
  { pages, root, siteDir, canonicalBase, robots, feeds, routes }: ComposeInputs,
  siteLabel: string,
): Promise<void> {
  if (canonicalBase !== undefined) {
    const routeList = pages.map((page) => page.route);
    await writeFile(join(siteDir, 'sitemap.xml'), sitemapXml(routeList, canonicalBase), 'utf8');
    console.log(`  sitemap.xml: ${routeList.length} urls -> ${siteLabel}/sitemap.xml`);
  }
  if (robots !== undefined) {
    if (existsSync(resolve(root, 'public', 'robots.txt'))) {
      throw new Error(
        '[compose] robots is declared and public/robots.txt exists — the file has one owner; drop one of them',
      );
    }
    await writeFile(join(siteDir, 'robots.txt'), robotsTxt(robots, canonicalBase), 'utf8');
    console.log(
      `  robots.txt -> ${siteLabel}/robots.txt${canonicalBase === undefined ? '' : ' (+ Sitemap line)'}`,
    );
  }
  if (feeds.length > 0) {
    if (canonicalBase === undefined) {
      throw new Error(
        '[compose] feeds are declared but canonicalBase is not — Atom links must be absolute; pass it in BuildOptions',
      );
    }
    for (const feed of feeds) {
      const dest = join(siteDir, feed.path);
      await mkdir(dirname(dest), { recursive: true });
      await writeFile(dest, atomXml(feed, canonicalBase, routes.routes), 'utf8');
      console.log(`  ${feed.path}: ${feed.entries.length} entries -> ${siteLabel}${feed.path}`);
    }
  }
}

export async function compose(inputs: ComposeInputs): Promise<void> {
  const { pages, notFound, root, siteDir, routes } = inputs;
  const served = await servedFileSet(inputs);
  auditLinks(
    [...pages, ...(notFound === null ? [] : [notFound])],
    routes,
    served,
  );

  await rm(siteDir, { recursive: true, force: true });
  await mkdir(siteDir, { recursive: true });

  // The accounting names the output dir as the consumer-project sees it, not as an
  // absolute path (names that surface in output are the declared names).
  const siteLabel = relative(root, siteDir).replaceAll('\\', '/');
  await copyVerbatim(inputs, siteLabel);
  await writePages(inputs, siteLabel);
  await writeRedirectStubs(inputs, served, siteLabel);
  await writeDerivedDocuments(inputs, siteLabel);
}
