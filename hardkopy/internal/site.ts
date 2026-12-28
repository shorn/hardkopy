/* Makes the model of a site (internal/model.ts). A build and dev make it from the same
   options, so what's refused here is refused in both. */
import { lstatSync } from 'node:fs';
import { readdir, stat } from 'node:fs/promises';
import { join, relative, resolve } from 'node:path';
import { normalizePath } from 'vite';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';
import { cleanPath, parseSiteUrl, prefixOfUrl } from '#hardkopy/internal/address.ts';
import { refuseClashes } from '#hardkopy/internal/clash.ts';
import { documentsOf } from '#hardkopy/internal/document.ts';
import type { ImageCollection } from '#hardkopy/internal/image-modules.ts';
import type { Site, SiteFile } from '#hardkopy/internal/model.ts';
import type { SourceFiles } from '#hardkopy/internal/source-files.ts';
import { declaredNotFound, declaredPages, declaredRedirects } from '#hardkopy/internal/routes.ts';

/** What a site is made of. */
export interface SiteParts {
  root: string;
  sitemap: Sitemap<unknown>;
  canonicalBase: string | undefined;
  /** robots.txt content (BuildOptions.robots). */
  robots: string | undefined;
  /** The images that the site's modules import, so the modules have to be loaded
      first. */
  images: ImageCollection;
  /** The `.md` files that a page's module imports itself (internal/host.ts). */
  markdownIn: (src: string) => readonly string[];
  source: SourceFiles;
  /** What Vite compiled the site's bundles into. Dev has none, because Vite serves it
      each module as it is. */
  compiled: readonly SiteFile[] | undefined;
}

/** Puts the model together, and refuses a site that couldn't be published as it
    says. */
export async function makeSite(parts: SiteParts): Promise<Site> {
  const { root, sitemap, canonicalBase, robots, images, markdownIn, source, compiled } = parts;
  const pages = declaredPages(sitemap, root, markdownIn);
  const addresses = addressesOf(sitemap, canonicalBase);
  const siteUrl = canonicalBase === undefined ? undefined : addresses[0];
  const redirects = declaredRedirects(sitemap, pages, siteUrl);
  const notFound = declaredNotFound(sitemap, root, markdownIn);
  const publicFiles = await filesIn(resolve(root, 'public'), 'public', (path) => `public/${path}`);
  refuseBadNames(publicFiles);
  const files = [
    ...(compiled ?? []),
    ...publicFiles,
    ...imageFiles(images, root),
    ...documentsOf(sitemap, pages, siteUrl, robots),
  ];
  const items = [...pages, ...redirects, ...files];
  refuseClashes(notFound === undefined ? items : [...items, notFound]);
  return {
    root,
    sitemap,
    canonicalBase,
    prefix: prefixOfUrl(addresses[0]),
    addresses,
    pages,
    notFound,
    redirects,
    files,
    byAddress: new Map(items.map((item) => [item.address, item])),
    source,
    hasCompiledFiles: compiled !== undefined,
  };
}

/** A file in public/ is published under its own name, so that has to be one that an address
    can have. Hardkopy doesn't change it, because somebody else may have asked for it. */
function refuseBadNames(files: readonly SiteFile[]): void {
  const bad = files.filter(({ address }) => address !== cleanPath(address));
  if (bad.length === 0) return;
  throw new Error(
    [
      "a file in public/ is published under its own name, and an address can't have a space, or any of ?, # and % — rename:",
      ...bad.map(({ name, address }) => `${name} to public${cleanPath(address)}`),
    ].join('\n  '),
  );
}

function addressesOf({ siteUrls = [] }: Sitemap<unknown>, canonicalBase: string | undefined): [URL, ...URL[]] {
  const listed = siteUrls.map((address) => parseSiteUrl(address, "an address in the sitemap's siteUrls"));
  const builtFor =
    canonicalBase === undefined
      ? new URL('/', listed[0] ?? 'https://site.invalid')
      : parseSiteUrl(canonicalBase, 'canonicalBase');
  return [builtFor, ...listed];
}

const imageFiles = (images: ImageCollection, root: string): SiteFile[] =>
  [...images].map(([address, source]) => ({
    kind: 'file',
    origin: 'image',
    name: `the image ${normalizePath(relative(root, source))}`,
    address,
    file: address.slice(1),
    content: { copyOf: source },
  }));

/** Every file in a folder, published at the path that it has there. */
export async function filesIn(
  dir: string,
  origin: SiteFile['origin'],
  nameOf: (path: string) => string,
): Promise<SiteFile[]> {
  // Not existsSync, which says no for a link that leads nowhere.
  if (lstatSync(dir, { throwIfNoEntry: false }) === undefined) return [];
  return (await listFiles(dir)).map((path) => ({
    kind: 'file',
    origin,
    name: nameOf(path),
    address: `/${path}`,
    file: path,
    content: { copyOf: join(dir, path) },
  }));
}

/** The path of every file below a folder. A symlink counts as what it leads to, which
    is why this isn't node's recursive readdir. If it leads nowhere, stat stops the
    build with its path. */
async function listFiles(dir: string): Promise<string[]> {
  const files: string[] = [];
  for (const name of await readdir(dir)) {
    const path = join(dir, name);
    if ((await stat(path)).isDirectory()) {
      files.push(...(await listFiles(path)).map((file) => `${name}/${file}`));
    } else {
      files.push(name);
    }
  }
  return files.sort();
}
