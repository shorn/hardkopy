/* The files that the site's code and markdown import, other than code: where each one would be
   published, and which the site says to publish.

   A file is published under /assets/, with a hash of its contents in its name. So the address
   is known as soon as the file is loaded, and dev and a build give the same one. */
import { createHash } from 'node:crypto';
import { access } from 'node:fs/promises';
import { basename, dirname, extname, relative, resolve } from 'node:path';
import { normalizePath } from 'vite';
import { cleanName } from '#hardkopy/internal/site/address.ts';
import { isImage } from '#hardkopy/internal/source/file-kind.ts';

export const IMAGE_URL_PREFIX = '/assets/image/';
export const FILE_URL_PREFIX = '/assets/file/';

/** One for each build, and one for a whole session of dev. Hardkopy's plugins fill it while the
    site's modules are loaded, and also while its scripts are compiled. */
export class ImportedFiles {
  /** The path inside the site (internal/site/address.ts) of each file → its absolute path. Two
      files with the same name and contents have one path, and are published once. */
  readonly byAddress = new Map<string, string>();
  readonly #addresses = new Map<string, string>();
  readonly #unknown = new Set<string>();
  readonly #published = new Map<string, ReadonlySet<string>>();

  /** Returns the path that the file has inside the site. */
  add(file: string, bytes: Buffer): string {
    const address = addressFor(file, bytes);
    this.byAddress.set(address, normalizePath(file));
    this.#addresses.set(normalizePath(file), address);
    return address;
  }

  /** The path of a file that was added. If it was edited since then, it's the last one. */
  addressOf(file: string): string | undefined {
    return this.#addresses.get(file);
  }

  /** For a file that neither Hardkopy nor a plugin of the site's knows what to do with. */
  addUnknown(file: string, bytes: Buffer): string {
    this.#unknown.add(normalizePath(file));
    return this.add(file, bytes);
  }

  isUnknown(file: string): boolean {
    return this.#unknown.has(file);
  }

  /** What a module passes to publishAsIs(), by absolute path. It takes the place of what the
      module passed before it was edited. */
  setPublishedBy(module: string, files: readonly string[]): void {
    if (files.length === 0) this.#published.delete(module);
    else this.#published.set(module, new Set(files));
  }

  isPublishedBy(module: string, file: string): boolean {
    return this.#published.get(module)?.has(file) ?? false;
  }
}

/** The source file can have any name, and the path has a clean one. */
export function addressFor(file: string, bytes: Buffer): string {
  const extension = extname(file);
  const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 8);
  const folder = isImage(file) ? IMAGE_URL_PREFIX : FILE_URL_PREFIX;
  // Not every server knows what a .JPG is.
  return `${folder}${cleanName(basename(file, extension))}-${hash}${extension.toLowerCase()}`;
}

const exists = (path: string): Promise<boolean> => access(path).then(() => true, () => false);

/** Where a file could be that's named by a path from the file that refers to it. A file in the
    asset-store is referred to as if it were in src/. It's the same path then, in
    out/asset-root/. */
export async function findImported(root: string, importer: string, path: string): Promise<{ found?: string; tried: string[] }> {
  const literal = resolve(dirname(importer), path);
  const inSrc = relative(resolve(root, 'src'), literal);
  const tried = inSrc.startsWith('..') ? [literal] : [literal, resolve(root, 'out', 'asset-root', inSrc)];
  const show = (file: string): string => normalizePath(relative(root, file));
  const hits = (await Promise.all(tried.map(async (file) => ((await exists(file)) ? [file] : [])))).flat();
  if (hits.length > 1) {
    const kind = isImage(path) ? 'image' : 'file';
    throw new Error(
      `ambiguous ${kind} ref: ${path} from ${show(importer)} — both ${hits.map(show).join(' and ')} exist; keep one`,
    );
  }
  return { tried: tried.map(show), ...(hits[0] === undefined ? {} : { found: normalizePath(hits[0]) }) };
}
