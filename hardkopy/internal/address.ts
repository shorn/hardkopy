/* Where a site is published, and what that puts in front of its URLs.

   A site can be published in a folder of its domain, as GitHub Pages does with
   https://shorn.github.io/hardkopy. The folder, /hardkopy, is the site's
   prefix, and every URL of the site starts with it. A site at the root of its
   domain has an empty prefix.

   So a path can be one of two things. Code that mixes them up works for a site
   at the root, and breaks for a site in a folder:
   - a path inside the site, such as /help or /assets/global.css. A route is one,
     and so is the place of a file in out/site/
   - a path on the domain, such as /hardkopy/help. This is what a browser asks
     for, so every URL that the build writes is one */

/** An address that a site is published at, such as 'https://shorn.github.io/hardkopy'.
    `where` is where the site says it, for the error. */
export function parseSiteUrl(address: string, where: string): URL {
  // Parsing isn't enough of a check: 'localhost:4173/docs' parses, with
  // 'localhost' as its scheme and no '/' at the start of its path.
  if (!/^https?:\/\//i.test(address) || !URL.canParse(address)) {
    throw new Error(`${where} is not a full address: ${address} — e.g. 'https://kopi.cloud'`);
  }
  return new URL(address);
}

/** A site's prefix, taken from its address: '/hardkopy' for
    'https://shorn.github.io/hardkopy'. It is '' for a site at the root of its
    domain, and for a site that gives no address. */
export const prefixOf = (canonicalBase: string | undefined): string =>
  canonicalBase === undefined ? '' : prefixOfUrl(parseSiteUrl(canonicalBase, 'canonicalBase'));

export const prefixOfUrl = (siteUrl: URL): string => siteUrl.pathname.replace(/\/+$/, '');

/** A path on the domain as a path inside the site: '/hardkopy/help' becomes
    '/help', and '/hardkopy/' becomes '/'. Undefined for a path outside the
    site. '/hardkopy' is outside: the home page's URL is '/hardkopy/', and what
    the one without the slash returns is the host's choice. */
export const withoutPrefix = (path: string, prefix: string): string | undefined =>
  path.startsWith(`${prefix}/`) ? path.slice(prefix.length) : undefined;

/** Refuses a path that a site declares, such as a route or a feed's, unless it's written
    in the one way that an address is looked up by: as a reader sees it, and not with the
    escapes of a URL (readAddress). A dot is an ordinary character, never the start of a
    file extension. `at` says whose path it is. */
export function refuseBadPath(path: string, at: string): void {
  const right = cleanPath(path);
  if (path === right) return;
  throw new Error(
    `${at}: ${path} can't be an address of the site — write ${right}. It has to start with '/', and can't ` +
      "have a '/' at the end, a '..', a space, an escape such as %20, or any of ?, # and %",
  );
}

/** The nearest path that can be an address of the site, which is the path itself if it
    already can. */
export function cleanPath(path: string): string {
  const parts = (decode(path) ?? path).split('/').filter((part) => !['', '.', '..'].includes(part));
  return `/${parts.map(cleanName).join('/')}`;
}

/** A name with a '-' for what can't be in an address of the site: spaces, and ?, # and %.
    A URL can only have those as escapes, and not every server finds a file by its escaped
    name. Vite's preview doesn't for a # (vite 8.0.16). */
export const cleanName = (name: string): string => name.replace(/[\s?#%]+/g, '-');

/** The address that a path in a URL leads to: without its query and fragment, and
    without escapes, as a server reads it. A browser asks for '/café?v=2' as
    '/caf%C3%A9?v=2', and that leads to '/café'. Undefined for a path with a broken
    escape, such as '/100%.svg', because a server answers that with an error. */
export const readAddress = (path: string): string | undefined => decode(path.split(/[?#]/)[0] ?? '');

/** A part of a URL without its escapes, or undefined if one of them is broken. */
export function decode(text: string): string | undefined {
  try {
    return decodeURIComponent(text);
  } catch {
    return undefined;
  }
}

/** The rest of a refusal that starts with a path outside the site: what is
    wrong with the path, and what to write instead. */
export function outsideSite(path: string, prefix: string): string {
  const inside = path === prefix ? `${prefix}/` : `${prefix}${path}`;
  return `is outside the site, which is at ${prefix}/ — write ${inside}, or a full address if it belongs to another site`;
}

/** The full address of something on the site. `siteUrl` is where the site is. */
export const fullUrl = (address: string, siteUrl: URL): URL =>
  new URL(prefixOfUrl(siteUrl) + address, siteUrl);

/** What dev answers for a path outside the site. The published site
    can't answer it either, because that part of the domain isn't the site's.
    So a page with a wrong URL breaks locally too, where the author sees it. */
export const outsideSiteHtml = (prefix: string): string =>
  '<!doctype html>\n' +
  '<html lang="en"><head><meta charset="utf-8"><title>Outside the site</title></head><body>\n' +
  `<p>This address is outside the site. The site is at <a href="${prefix}/">${prefix}/</a>.</p>\n` +
  '</body></html>\n';
