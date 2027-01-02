/* What is at an address that the site uses. This is the only place that answers
   it, whether the address is in markdown, on a page or in a stylesheet, so the same
   address is right everywhere or wrong everywhere.

   It's answered as a browser would: URL makes the address into a full one, starting
   from where it's written, and the part of that inside the site is looked up in the
   model (internal/site/site-model.ts). */
import { existsSync } from 'node:fs';
import { basename, extname, join } from 'node:path';
import {
  cleanName,
  fullUrl,
  outsideSite,
  prefixOfUrl,
  readAddress,
  withoutPrefix,
} from '#hardkopy/internal/site/address.ts';
import { FILE_URL_PREFIX, IMAGE_URL_PREFIX } from '#hardkopy/internal/source/imported-file.ts';
import type { Site, SiteItem, SiteNotFoundPage, SitePage } from '#hardkopy/internal/site/site-model.ts';
import { nearestRoute } from '#hardkopy/internal/site/nearest.ts';

/** What an address leads to. */
export interface Found {
  /** The full address, as a browser works it out from where the address is written.
      Absent if a browser can't: it's malformed, or it's relative and isn't written at
      one address. */
  url?: URL | undefined;
  /** What the site has there. Absent if nothing is, or if the address isn't on the
      site. */
  item?: SiteItem | undefined;
  /** What's wrong with the address, and what to write instead. It's the rest of a
      sentence that starts with the address. */
  problem?: string | undefined;
}

/** `from` is the full address of whatever the address is written in, which is where
    a relative one starts. It's undefined for something that isn't read at one address,
    such as the not-found page. */
export function lookUp(site: Site, written: string, from: URL | undefined): Found {
  // A browser takes these off, and no other kind of space.
  const address = written.replace(/^[\0- ]+|[\0- ]+$/g, '');
  const start = from ?? (isRelative(address) ? undefined : site.addresses[0]);
  const url = URL.parse(address, start) ?? undefined;
  const problem = whyMalformed(address);
  if (problem !== undefined) return { url, problem };
  if (url !== undefined) return { url, ...findInSite(site, address, url) };
  // It leads to whatever it's written in.
  if (address === '' || address.startsWith('#')) return {};
  return {
    problem: isRelative(address)
      ? "is relative, so it leads somewhere different from each address that it's read at — " +
        `start it with ${site.prefix}/ or https://`
      : "isn't an address that a browser can read — check the website's name in it",
  };
}

/** The full address of a page, which is where the relative addresses on it start. The
    not-found page is read at any address, so it has none. */
export const urlOfPage = (site: Site, { address }: SitePage | SiteNotFoundPage): URL | undefined =>
  address === undefined ? undefined : fullUrl(address, site.addresses[0]);

/** Whether a full address is one that the site publishes at. It can start with any of
    the site's own addresses, and nothing has to be there. */
export const isOnSite = (site: Site, url: URL): boolean => pathInSite(site, url) !== undefined;

/** Whether an address starts from where it's written. */
export const isRelative = (address: string): boolean => !hasScheme(address) && !address.startsWith('/');

const hasScheme = (address: string): boolean => /^[a-z][a-z0-9+.-]*:/i.test(address);

/** The start of an address that has a website's name first, with a port or a path
    after it: 'localhost:4173', 'github.com/shorn' and 'www.kopi.cloud'. A browser takes
    what's before the ':' for a scheme, and a name without one for a folder. */
const startsWithWebsite = /^(?:localhost:\d|www\.|(?:[a-z0-9-]+\.)+[a-z]{2,}(?::\d|\/))/i;

/** What's wrong with how an address is written, if it's certain without knowing the
    site. A browser reads most of these without a complaint, as something else. */
function whyMalformed(address: string): string | undefined {
  if (address !== address.trim()) {
    return 'starts or ends with a space that a browser keeps, such as &nbsp; — delete it';
  }
  if (!hasScheme(address) || /^https?:\/\/[^/\\]/i.test(address)) return undefined;
  if (startsWithWebsite.test(address)) {
    return "isn't a full address — write https:// or http:// in front of it";
  }
  // 'https:/github.com', and every misspelling that only has the letters of 'http'.
  // They all have a 't', and 'ssh' doesn't.
  if (/^[hps]*t[htps]+:/i.test(address)) {
    return `isn't a full address — write ${address.replace(/^[^:]*:[/\\]*/, 'https://')}`;
  }
  // new URL('./clip.mp4', import.meta.url) is one of these while a page is rendered.
  if (/^file:/i.test(address)) {
    return 'is a file on this computer, and no reader has it — put it in public/ and import it from there';
  }
  return undefined;
}

/** What the site has at `url`. `address` is how that was written. */
function findInSite(site: Site, address: string, url: URL): Found {
  const isFull = hasScheme(address) || address.startsWith('//');
  const path = isFull ? pathInSite(site, url) : withoutPrefix(url.pathname, site.prefix);
  if (path === undefined) {
    if (isFull) return {};
    return { problem: outsideSite(isRelative(address) ? url.pathname : withoutQuery(address), site.prefix) };
  }
  const item = site.byAddress.get(readAddress(path) ?? '');
  if (item?.kind === 'redirect') {
    return { item, problem: `points at a redirect — link its target ${site.prefix}${item.to.address} directly` };
  }
  if (item !== undefined || isExternal(site, url) || isLeftOut(site, path)) return { item };
  return nothingAt(site, path, address);
}

/** The path inside the site that a full address leads to, or undefined if it leads
    somewhere else. It can start with any of the site's own addresses, by http or
    https. */
function pathInSite({ addresses }: Site, url: URL): string | undefined {
  // The longest comes first, because one of the site's addresses can be in a folder
  // of another.
  for (const siteUrl of addresses.toSorted((a, b) => b.pathname.length - a.pathname.length)) {
    if (url.host !== siteUrl.host) continue;
    const prefix = prefixOfUrl(siteUrl);
    // A site gives its own address without the last slash, so a link can too.
    if (url.pathname === prefix) return '/';
    const path = withoutPrefix(url.pathname, prefix);
    if (path !== undefined) return path;
  }
  return undefined;
}

/** Whether a site lists an address in its externalUrls. It can be used with any
    query and fragment, and on any of the site's own addresses. */
function isExternal(site: Site, url: URL): boolean {
  const placeOf = (it: URL): string => pathInSite(site, it) ?? it.host + it.pathname;
  return Object.values(site.sitemap.externalUrls ?? {}).some((listed) => {
    const listedUrl = URL.parse(listed, site.addresses[0]);
    return listedUrl !== null && placeOf(listedUrl) === placeOf(url);
  });
}

/** Whether a path is for something that the site has when it's published, and that
    isn't made this time.
    - In dev that's the compiled files. '/assets/' is Vite's default build.assetsDir
      (vite 8.0.16). Imported files are there too, and dev has those.
    - A build without a canonicalBase writes no sitemap.xml. That's how a site is built
      for a test address, and its links are for the published one. */
const isLeftOut = ({ hasCompiledFiles, canonicalBase, sitemap }: Site, path: string): boolean =>
  (!hasCompiledFiles && path.startsWith('/assets/') && !isOfImported(path)) ||
  (canonicalBase === undefined && sitemap.siteUrls !== undefined && path === '/sitemap.xml');

const isOfImported = (path: string): boolean => path.startsWith(IMAGE_URL_PREFIX) || path.startsWith(FILE_URL_PREFIX);

const withoutQuery = (address: string): string => address.split(/[?#]/)[0] ?? '';

/** What's wrong with a path inside the site that has nothing at it. `written` is the
    address that led there. */
function nothingAt(site: Site, path: string, written: string): Found {
  const { root, pages, prefix } = site;
  const address = readAddress(path);
  if (address === undefined) {
    return { problem: "has a % that isn't part of an escape such as %20 — write %25 for a %" };
  }
  const page = pages.find(({ file }) => `/${file}` === address);
  if (page !== undefined) {
    return { problem: `names a page's file, not its URL — link ${prefix}${page.address}` };
  }
  if (isOfImported(address)) {
    const [kind, a] = address.startsWith(IMAGE_URL_PREFIX) ? ['image', 'an'] : ['file', 'a'];
    return {
      problem:
        `is the address of ${a} ${kind} that isn't published — import the ${kind} at the top of a file, ` +
        'because import() can be too late, and use the address that the import gives',
    };
  }
  // A page is rendered by Vite's dev server, in a build too (internal/build/host.ts), and an
  // import there gives a file the address that it has on that server: its path.
  if (extname(address) !== '' && existsSync(join(root, address))) {
    const name = cleanName(basename(address));
    return {
      problem:
        `is where ${address.slice(1)} is in the project, and it isn't published there — import it, without a ` +
        `query such as ?url, or put it in public/ as ${name} and import it from there`,
    };
  }
  const where = isRelative(written) ? `leads to ${prefix}${address}, which ` : '';
  return {
    problem: `${where}isn't on the site or in externalUrls${whatToWrite(site, address, written)}`,
  };
}

function whatToWrite({ pages, files, byAddress, prefix }: Site, address: string, written: string): string {
  if (startsWithWebsite.test(written)) return ` — for another website, write https://${written}`;
  const index = byAddress.get(address.replace(/\/?$/, '/index.html'));
  if (index !== undefined) return ` — a folder has no address, so write ${prefix}${index.address}`;
  return (
    nearestRoute(address, pages, prefix) ||
    nearestRoute(address, files, prefix) ||
    (extname(address) === '' ? '' : " — there's no such file in public/")
  );
}
