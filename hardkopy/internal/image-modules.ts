/* Image references as typed modules — the one plugin both Vite instances run.

   The crux it closes: pages execute in the host (ssrLoadModule), where an
   asset import would resolve to a dev URL and emit nothing, while emission
   and hashing live in the pack bundle, whose inputs are only the declared
   packs. Neither instance alone can promise "an imported image reaches
   out/site/", so this plugin makes the promise instead: enforce 'pre' + load
   claims image ids before Vite's own asset handling in either instance
   (verified against vite 8.4.6), answers with a module exporting the
   published URL, and records source → URL in a per-run collection that
   compose copies into out/site/ — a byte copy, no transform, which is what
   keeps a gif byte-identical.

   Resolution is the reference rule made mechanical: a relative image ref
   resolves literally first, then against the same position under out/asset-root/
   (the mirrored store); both existing is ambiguous and fatal, neither is
   dangling and fatal, naming the importer both times.

   URLs are deterministic — /assets/image/<stem>-<hash8><ext>, hashed from
   the bytes, with the site's prefix in front — so dev serves the very URL
   build emits, off the same collection. The default export inlines as a data:
   URI under the consumer-project's inline limit (vite's own semantics, applied in
   dev too, where vite's build-only inlining would not); `url` always names a
   file, because a real-URL position (og:image) cannot take a data: URI. compose
   emits a file if its URL is in something that it writes, under the limit or not,
   so `url` cannot dangle.

   Ids with a query (?url, ?raw) keep Vite's own handling, as isMdModuleId
   does for md. */
import { createHash } from 'node:crypto';
import { access, readFile } from 'node:fs/promises';
import { basename, dirname, extname, join, relative, resolve } from 'node:path';
import { normalizePath, type Plugin, type ResolvedConfig } from 'vite';
import { imageMime } from '#hardkopy/internal/image-kind.ts';

export interface CollectedImage {
  /** normalizePath'd absolute path of the file. */
  source: string;
  /** Whether the default export is a data: URI, so that a page can show the image
      without the file. */
  isInline: boolean;
}

/** The images by their paths inside the site (internal/address.ts). Filled by
    load() in whichever instance meets the module, read by compose and the dev
    server. One per run, created where both instances are reachable
    (tooling/build.ts, internal/dev-server.ts). */
export type ImageCollection = Map<string, CollectedImage>;

export const IMAGE_URL_PREFIX = '/assets/image/';

/** How the module that a .md file compiles to imports a file of the asset root
    (internal/md-transform.ts). */
const ASSET_ROOT_IMPORT = '/out/asset-root/';

const exists = (p: string): Promise<boolean> => access(p).then(() => true, () => false);

const moduleOf = (url: string, value = url): string =>
  `export default ${JSON.stringify(value)};\nexport const url = ${JSON.stringify(url)};\n`;

export function imageModulesPlugin(
  root: string,
  collection: ImageCollection,
  prefix: string,
): Plugin {
  const rootDir = normalizePath(root);
  const srcDir = resolve(root, 'src');
  const assetDir = resolve(root, 'out', 'asset-root');
  const show = (p: string): string => normalizePath(relative(root, p));
  let limit: ResolvedConfig['build']['assetsInlineLimit'] = 4096;

  /** By the same limit as Vite's own assets (vite 8.4.6). */
  const isUnderLimit = (file: string, bytes: Buffer): boolean =>
    (typeof limit === 'function' ? limit(file, bytes) : undefined) ??
    bytes.length < (typeof limit === 'number' ? limit : 4096);

  return {
    name: 'hardkopy-image-modules',
    enforce: 'pre',
    configResolved(config) {
      limit = config.build.assetsInlineLimit;
    },
    async resolveId(source, importer) {
      if (importer === undefined || source.includes('?')) return null;
      if (imageMime(source) === undefined) return null;
      if (source.startsWith(ASSET_ROOT_IMPORT)) {
        const file = join(root, source);
        if (await exists(file)) return normalizePath(file);
        // named as the prose has it, without the /out
        const ref = source.slice('/out'.length);
        throw new Error(`dangling image ref: ${ref} from ${show(importer)} — tried ${show(file)}`);
      }
      // Only site-relative refs are ours; anything else keeps Vite's handling.
      if (!source.startsWith('./') && !source.startsWith('../')) return null;
      if (!normalizePath(importer).startsWith(`${rootDir}/`)) return null;

      const literal = resolve(dirname(importer), source);
      const srcRel = relative(srcDir, literal);
      const overlay = srcRel.startsWith('..') ? null : resolve(assetDir, srcRel);
      const [literalHit, overlayHit] = await Promise.all([
        exists(literal),
        overlay === null ? Promise.resolve(false) : exists(overlay),
      ]);

      if (literalHit && overlayHit) {
        throw new Error(
          `ambiguous image ref: ${source} from ${show(importer)} — both ${show(literal)} and ${show(overlay!)} exist; keep one`,
        );
      }
      if (literalHit) return normalizePath(literal);
      if (overlayHit) return normalizePath(overlay!);
      const tried = overlay === null ? show(literal) : `${show(literal)} and ${show(overlay)}`;
      throw new Error(
        `dangling image ref: ${source} from ${show(importer)} — tried ${tried}`,
      );
    },
    async load(id) {
      if (id.includes('?')) return null;
      const mime = imageMime(id);
      if (mime === undefined) return null;
      // `import logo from '/logo.svg'` is a file in public/, which is published
      // under its own name
      if (await exists(join(root, 'public', id))) return moduleOf(`${prefix}${id}`);
      const ext = extname(id);
      const bytes = await readFile(id);
      const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 8);
      // each of these would break the address up, in a path, a srcset or a style
      const stem = basename(id, ext).replace(/[\s#?%()'"\\,]+/g, '-');
      const path = `${IMAGE_URL_PREFIX}${stem}-${hash}${ext}`;
      const isInline = isUnderLimit(id, bytes);
      collection.set(path, { source: normalizePath(id), isInline });
      const url = `${prefix}${path}`;
      return moduleOf(url, isInline ? `data:${mime};base64,${bytes.toString('base64')}` : url);
    },
  };
}
