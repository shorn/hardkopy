/* The files that the build writes itself, beside the pages: sitemap.xml,
   robots.txt, the feeds and the redirects. Their text only depends on what the site
   declares, so it's written along with the model, and a mistake in it is found before
   any page is rendered. */
import type { Feed, FeedEntry } from '#hardkopy/declaration/feed.ts';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';
import { fullUrl, prefixOfUrl, refuseBadPath } from '#hardkopy/internal/site/address.ts';
import type { SiteFile, SitePage } from '#hardkopy/internal/site/site-model.ts';

/** Every one that this site has. A site without a canonicalBase has no
    sitemap.xml, which takes full addresses. */
export function documentsOf(
  { feeds = [] }: Sitemap<unknown>,
  pages: readonly SitePage[],
  siteUrl: URL | undefined,
  robots: string | undefined,
): SiteFile[] {
  return [
    ...(siteUrl === undefined
      ? []
      : [document("the build's sitemap.xml", '/sitemap.xml', sitemapXml(pages, siteUrl))]),
    ...(robots === undefined
      ? []
      : [document('the robots option', '/robots.txt', robotsTxt(robots, siteUrl))]),
    ...feeds.map((feed) => {
      refuseBadPath(feed.path, `the feed "${feed.title}"`);
      return document(`the feed "${feed.title}"`, feed.path, atomXml(feed, siteUrl));
    }),
  ];
}

const document = (name: string, address: string, text: string): SiteFile => ({
  kind: 'file',
  origin: 'document',
  name,
  address,
  file: address.slice(1),
  content: { text },
});

const entities: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  "'": '&apos;',
  '"': '&quot;',
};

/** Escapes a text or an attribute, for the XML and the HTML that Hardkopy writes itself. */
export const escapeMarkup = (value: string): string => value.replace(/[&<>'"]/g, (c) => entities[c] ?? c);

/** sitemap.xml per the sitemaps.org protocol: one loc-only url per declared
    route, in declaration order. Redirect stubs and the notFound page are not
    routes and never appear. lastmod and friends would need facts Hardkopy
    does not hold — metadata is opaque (decisions.md) — so a page-level
    field waits for a demand. */
function sitemapXml(pages: readonly SitePage[], siteUrl: URL): string {
  const locs = pages.map(
    ({ address }) => `<url><loc>${escapeMarkup(fullUrl(address, siteUrl).href)}</loc></url>`,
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
function robotsTxt(content: string, siteUrl: URL | undefined): string {
  if (content.trim() === '') {
    throw new Error('robots content is empty — omit the option instead');
  }
  if (SITEMAP_LINE.test(content)) {
    throw new Error(
      'robots content carries a Sitemap: line — it is derived: appended when canonicalBase is present',
    );
  }
  const body = content.endsWith('\n') ? content : `${content}\n`;
  return siteUrl === undefined
    ? body
    : `${body}\nSitemap: ${fullUrl('/sitemap.xml', siteUrl).href}\n`;
}

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const RFC3339 = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;

/** Atom timestamps are RFC 3339; a date-only value is emitted as UTC
    midnight. Anything else is fatal naming feed, entry and field. */
function atomDate(feed: Feed, entry: FeedEntry, field: string, value: string): string {
  if (DATE_ONLY.test(value)) return `${value}T00:00:00Z`;
  if (RFC3339.test(value)) return value;
  throw new Error(
    `feed ${feed.path}: entry "${entry.title}" ${field} is not a date: ${value} — YYYY-MM-DD or RFC 3339`,
  );
}

/** An entry's link as a full address. A path starts from where the site is, and not from
    the root of its domain, whether it has a '/' in front or not. Whether the link leads
    anywhere is checked along with the pages (internal/check/check-address.ts). */
export const entryAddress = (link: string, siteUrl: URL): string =>
  URL.parse(link.startsWith('/') ? `.${link}` : link, fullUrl('/', siteUrl))?.href ?? link;

/** One Atom entry's rows. The refusals are RFC 4287's own requirements, surfaced
    with the fix: an entry has an id (defaulted from its link), and carries content or
    an alternate link. */
function atomEntry(feed: Feed, entry: FeedEntry, siteUrl: URL): string[] {
  const link = entry.link === undefined ? null : entryAddress(entry.link, siteUrl);
  const id = entry.id ?? link;
  if (id === null) {
    throw new Error(
      `feed ${feed.path}: entry "${entry.title}" has no link and no id — give it one (the id defaults to the resolved link)`,
    );
  }
  if (link === null && entry.content === undefined) {
    throw new Error(
      `feed ${feed.path}: entry "${entry.title}" has neither link nor content — an entry is a page reference or its own announcement`,
    );
  }
  return [
    '<entry>',
    `<title>${escapeMarkup(entry.title)}</title>`,
    `<id>${escapeMarkup(id)}</id>`,
    ...(link === null ? [] : [`<link rel="alternate" href="${escapeMarkup(link)}"/>`]),
    ...(entry.published === undefined
      ? []
      : [`<published>${atomDate(feed, entry, 'published', entry.published)}</published>`]),
    `<updated>${atomDate(feed, entry, 'updated', entry.updated)}</updated>`,
    ...(entry.summary === undefined ? [] : [`<summary>${escapeMarkup(entry.summary)}</summary>`]),
    ...(entry.content === undefined ? [] : [`<content>${escapeMarkup(entry.content)}</content>`]),
    '</entry>',
  ];
}

/** One Atom document (RFC 4287) from one declared feed. Same stance as
    sitemap.xml above: Hardkopy holds no metadata, so every fact arrives as
    FeedEntry data the consumer-project mapped itself. Deterministic — the feed's
    updated is its newest entry's, never the build clock. */
function atomXml(feed: Feed, siteUrl: URL | undefined): string {
  if (siteUrl === undefined) {
    throw new Error(
      'feeds are declared but canonicalBase is not — Atom links must be absolute; pass it in BuildOptions',
    );
  }
  if (feed.entries.length === 0) {
    throw new Error(
      `feed ${feed.path} has no entries — the feed's updated is its newest entry's`,
    );
  }
  const feedUrl = fullUrl(feed.path, siteUrl).href;
  const updated = feed.entries
    .map((entry) => atomDate(feed, entry, 'updated', entry.updated))
    .reduce((a, b) => (new Date(a).getTime() >= new Date(b).getTime() ? a : b));
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<feed xmlns="http://www.w3.org/2005/Atom">',
    `<title>${escapeMarkup(feed.title)}</title>`,
    `<id>${escapeMarkup(feedUrl)}</id>`,
    `<link rel="self" href="${escapeMarkup(feedUrl)}"/>`,
    `<link rel="alternate" href="${escapeMarkup(fullUrl('/', siteUrl).href)}"/>`,
    `<updated>${updated}</updated>`,
    `<author><name>${escapeMarkup(feed.author)}</name></author>`,
    ...feed.entries.flatMap((entry) => atomEntry(feed, entry, siteUrl)),
    '</feed>',
    '',
  ].join('\n');
}

/** The emitted redirect page: a meta refresh inside an ordinary page, so it
    is served like any other page; noindex so the stub never outranks its
    target, a canonical when the build knows the absolute base, and a plain
    link for anything that refreshes nothing.
    `to` is a route. The target is written twice, and nothing checks either
    copy: the checks read pages, and a stub isn't one. */
export function redirectStubHtml(to: string, siteUrl: URL | undefined): string {
  const target = escapeMarkup((siteUrl ? prefixOfUrl(siteUrl) : '') + to);
  const canonical =
    siteUrl === undefined
      ? ''
      : `<link rel="canonical" href="${escapeMarkup(fullUrl(to, siteUrl).href)}">\n`;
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
