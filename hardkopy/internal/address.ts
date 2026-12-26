/* Where a site is published, and what that puts in front of its URLs.

   A site can be published in a folder of its domain, as GitHub Pages does with
   https://shorn.github.io/hardkopy. The folder, /hardkopy, is the site's
   prefix, and every URL of the site starts with it. A site at the root of its
   domain has an empty prefix.

   So a path can be one of two things. Code that mixes them up works for a site
   at the root, and breaks for a site in a folder:
   - a path inside the site, such as /help or /assets/pack.css. A route is one,
     and so is the place of a file in out/site/
   - a path on the domain, such as /hardkopy/help. This is what a browser asks
     for, so every URL that the build writes is one

   Must not import vite, because preview imports this file and has no other use
   for vite. */

/** A site's prefix, taken from its address: '/hardkopy' for
    'https://shorn.github.io/hardkopy'. It is '' for a site at the root of its
    domain, and for a site that gives no address. */
export function prefixOf(canonicalBase: string | undefined): string {
  if (canonicalBase === undefined) return '';
  // Parsing isn't enough of a check: 'localhost:4173/docs' parses, with
  // 'localhost' as its scheme and no '/' at the start of its path.
  if (!/^https?:\/\//i.test(canonicalBase) || !URL.canParse(canonicalBase)) {
    throw new Error(
      `canonicalBase is not a full address: ${canonicalBase} — e.g. 'https://kopi.cloud'`,
    );
  }
  return new URL(canonicalBase).pathname.replace(/\/+$/, '');
}

/** A path on the domain as a path inside the site: '/hardkopy/help' becomes
    '/help', and '/hardkopy/' becomes '/'. Undefined for a path outside the
    site. '/hardkopy' is outside: the home page's URL is '/hardkopy/', and what
    the one without the slash returns is the host's choice. */
export const withoutPrefix = (path: string, prefix: string): string | undefined =>
  path.startsWith(`${prefix}/`) ? path.slice(prefix.length) : undefined;

/** A path as the names in it are written in the source: '/caf%C3%A9' becomes
    '/café'. A browser escapes every address that it asks for, and the name of a
    file or a route is never escaped, so a path has to go through here before it
    is compared with one of those. A '%' that doesn't start an escape, as in
    '/50%off', stands for itself. */
export const decodePath = (path: string): string =>
  path.replace(/(?:%[0-9a-f]{2})+/gi, (escapes) => {
    try {
      return decodeURIComponent(escapes);
    } catch {
      return escapes;
    }
  });

/** The other way round: a path that has names in it, as an address. Only what
    would end or break the address is escaped, because a browser does the rest. */
export const encodePath = (path: string): string =>
  path.replace(/[\s%?#]/g, encodeURIComponent);

/** The rest of a refusal that starts with a path outside the site: what is
    wrong with the path, and what to write instead. */
export function outsideSite(path: string, prefix: string): string {
  const rest = path.startsWith(prefix) ? path.slice(prefix.length) : path;
  // the home page, without the slash that belongs to its URL
  const isHome = rest === '' || /^[?#]/.test(rest);
  const inside = isHome ? `${prefix}/${rest}` : `${prefix}${path}`;
  return `is outside the site, which is at ${prefix}/ — write ${inside}, or a full address if it belongs to another site`;
}

/** A path inside the site as a full address, for a document that is read away
    from the site, such as sitemap.xml or a feed. */
export const fullAddress = (path: string, canonicalBase: string): string =>
  new URL(`${prefixOf(canonicalBase)}${path}`, canonicalBase).href;

/** What dev and preview answer for a path outside the site. The published site
    can't answer it either, because that part of the domain isn't the site's.
    So a page with a wrong URL breaks locally too, where the author sees it. */
export const outsideSiteHtml = (prefix: string): string =>
  '<!doctype html>\n' +
  '<html lang="en"><head><meta charset="utf-8"><title>Outside the site</title></head><body>\n' +
  `<p>This address is outside the site. The site is at <a href="${prefix}/">${prefix}/</a>.</p>\n` +
  '</body></html>\n';
