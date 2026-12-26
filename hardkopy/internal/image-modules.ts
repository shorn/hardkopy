/* Image references as typed modules — the one plugin both Vite instances run.

   The crux it closes: pages execute in the host (ssrLoadModule), where an
   asset import would resolve to a dev URL and emit nothing, while emission
   and hashing live in the pack bundle, whose inputs are only the declared
   packs. Neither instance alone can promise "an imported image reaches
   out/site/", so this plugin makes the promise instead: enforce 'pre' + load
   claims image ids before Vite's own asset handling in either instance
   (verified against vite 8.0.16), answers with a module exporting the
   published URL, and records source → URL in a per-run collection that
   compose copies into out/site/ — a byte copy, no transform, which is what
   keeps a gif byte-identical.

   Resolution is the reference rule made mechanical: a relative image ref
   resolves literally first, then against the same position under out/asset-root/
   (the mirrored store); both existing is ambiguous and fatal, neither is
   dangling and fatal, naming the importer both times.

   URLs are deterministic — /assets/image/<stem>-<hash8><ext>, hashed from
   the bytes, with the site's prefix in front — so dev serves the very URL
   build emits, off the same collection. The extension is in small letters,
   whatever the file's is, because some hosts work out a file's type from the
   exact extension. The default export inlines as a data:
   URI under the consumer-project's inline limit (vite's own semantics, applied in
   dev too, where vite's build-only inlining would not); `url` always names a
   file, because a real-URL position (og:image) cannot take a data: URI. compose
   emits the files whose URL a page has, under the limit or not, so `url` cannot
   dangle.

   Ids with a query (?url, ?raw) keep Vite's own handling, as isMdModuleId
   does for md. */
import { createHash } from 'node:crypto';
import { access, readFile } from 'node:fs/promises';
import { basename, dirname, extname, join, relative, resolve } from 'node:path';
import { normalizePath, type Plugin } from 'vite';
import { imageMime } from '#hardkopy/internal/image-kind.ts';

/** The image's path inside the site (internal/address.ts) → normalizePath'd
    absolute source path. Filled by load() in whichever instance meets the
    module, read by compose and the dev server. One per run, created where
    both instances are reachable (tooling/build.ts, internal/dev-server.ts). */
export type ImageCollection = Map<string, string>;

export const IMAGE_URL_PREFIX = '/assets/image/';

/** How the module that a .md file compiles to imports a file of the asset root
    (internal/md-transform.ts). */
const ASSET_ROOT_IMPORT = '/out/asset-root/';

const exists = (p: string): Promise<boolean> => access(p).then(() => true, () => false);

export function imageModulesPlugin(
  root: string,
  collection: ImageCollection,
  prefix: string,
): Plugin {
  const rootDir = normalizePath(root);
  const srcDir = resolve(root, 'src');
  const assetDir = resolve(root, 'out', 'asset-root');
  const show = (p: string): string => normalizePath(relative(root, p));
  let inlineLimit = 4096;

  return {
    name: 'hardkopy-image-modules',
    enforce: 'pre',
    configResolved(config) {
      const limit = config.build.assetsInlineLimit;
      if (typeof limit === 'number') inlineLimit = limit;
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
      const ext = extname(id);
      const bytes = await readFile(id);
      const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 8);
      const path = `${IMAGE_URL_PREFIX}${basename(id, ext)}-${hash}${ext.toLowerCase()}`;
      collection.set(path, normalizePath(id));
      const url = `${prefix}${path}`;
      const value =
        bytes.length <= inlineLimit ? `data:${mime};base64,${bytes.toString('base64')}` : url;
      return `export default ${JSON.stringify(value)};\nexport const url = ${JSON.stringify(url)};\n`;
    },
  };
}
