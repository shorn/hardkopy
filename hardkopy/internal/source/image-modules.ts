/* Image references as typed modules — the one plugin both Vite instances run.

   The crux it closes: pages execute in the host (ssrLoadModule), where an
   asset import would resolve to a dev URL and emit nothing, while emission
   and hashing live in the build that compiles what a browser gets, whose inputs are only
   that. Neither instance alone can promise "an imported image reaches
   out/site/", so this plugin makes the promise instead: enforce 'pre' + load
   claims image ids before Vite's own asset handling in either instance
   (verified against vite 8.0.16), answers with a module exporting the
   published URL, and records source → URL in a per-run collection, which goes
   into the model of the site (internal/site/site-model.ts). The published file is a byte
   copy, no transform, which is what keeps a gif byte-identical.

   Resolution is the reference rule made mechanical: a relative image ref
   resolves literally first, then against the same position under out/asset-root/
   (the mirrored store); both existing is ambiguous and fatal, neither is
   dangling and fatal, naming the importer both times.

   URLs are deterministic — /assets/image/<stem>-<hash8><ext>, hashed from
   the bytes, with the site's prefix in front — so dev serves the very URL
   build emits, off the same collection. The default export inlines as a data:
   URI under the consumer-project's inline limit (vite's own semantics, applied in
   dev too, where vite's build-only inlining would not); `url` always names an
   emitted file, because a real-URL position (og:image) cannot take a data: URI —
   an under-limit file is emitted regardless, so `url` cannot dangle.

   A file in public/ keeps its own address, so an import of one, as in
   `import logo from '/logo.svg'`, gives that and publishes nothing more. Vite would
   do the same, but for a small SVG, which it makes a data: URI on a page and not in
   a script (vite 8.0.16).

   Ids with a query (?url, ?raw) keep Vite's own handling, as isMdModuleId
   does for md. */
import { createHash } from 'node:crypto';
import { access, readFile } from 'node:fs/promises';
import { basename, dirname, extname, join, relative, resolve } from 'node:path';
import { normalizePath, type Plugin } from 'vite';
import { cleanName } from '#hardkopy/internal/site/address.ts';
import { contentTypeOf, isImage } from '#hardkopy/internal/source/content-type.ts';

/** The image's path inside the site (internal/site/address.ts) → normalizePath'd
    absolute source path. Filled by load() in whichever instance meets the
    module. One per run, created where both instances are reachable
    (tooling/build.ts, internal/build/dev-server.ts). Two images with the same name and
    contents have one path, and are one image. The source file can have any name, and
    the path has a clean one (cleanName). */
export type ImageCollection = Map<string, string>;

export const IMAGE_URL_PREFIX = '/assets/image/';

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

  const isInPublic = async (path: string): Promise<boolean> =>
    path.startsWith('/') && exists(join(root, 'public', path));

  /** The address of a file in public/ stays as it is. Vite also takes '/' as the
      root of the project, or of the disk. A path that's none of these is refused
      here, because Vite doesn't refuse it on a page (vite 8.0.16), and nothing
      later knows the importer. */
  async function resolveRooted(source: string, importer: string): Promise<string | null> {
    if (await isInPublic(source)) return source;
    const isFile = source.startsWith('/@fs/') || (await exists(join(root, source))) || (await exists(source));
    if (isFile) return null;
    throw new Error(
      `dangling image ref: ${source} from ${show(importer)} — tried public${source} and ${source.slice(1)}`,
    );
  }

  return {
    name: 'hardkopy-image-modules',
    enforce: 'pre',
    configResolved(config) {
      const limit = config.build.assetsInlineLimit;
      if (typeof limit === 'number') inlineLimit = limit;
    },
    async resolveId(source, importer) {
      if (importer === undefined || source.includes('?')) return null;
      if (!isImage(source)) return null;
      if (!normalizePath(importer).startsWith(`${rootDir}/`)) return null;
      if (source.startsWith('/')) return resolveRooted(source, importer);
      // An alias, or an image in a package, keeps Vite's handling.
      if (!source.startsWith('./') && !source.startsWith('../')) return null;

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
        `dangling image ref: ${source} from ${show(importer)} — tried ${tried} (a dangling reference is fatal at build — goal.md)`,
      );
    },
    async load(id) {
      if (id.includes('?') || !isImage(id)) return null;
      if (await isInPublic(id)) return imageModule(prefix + id);
      const ext = extname(id);
      const bytes = await readFile(id);
      const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 8);
      const path = `${IMAGE_URL_PREFIX}${cleanName(basename(id, ext))}-${hash}${ext}`;
      collection.set(path, normalizePath(id));
      const url = `${prefix}${path}`;
      const value =
        bytes.length <= inlineLimit ? `data:${contentTypeOf(id)};base64,${bytes.toString('base64')}` : url;
      return imageModule(value, url);
    },
  };
}

const imageModule = (value: string, url = value): string =>
  `export default ${JSON.stringify(value)};\nexport const url = ${JSON.stringify(url)};\n`;
