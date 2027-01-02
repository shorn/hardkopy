/* What an import of an image or a font gives: the URL that it's published at. Both Vite
   instances have this plugin.

   The crux it closes: pages execute in the host (ssrLoadModule), where an
   asset import would resolve to a dev URL and emit nothing, while emission
   and hashing live in the build that compiles what a browser gets, whose inputs are only
   that. Neither instance alone can promise "an imported image reaches
   out/site/", so this plugin makes the promise instead: enforce 'pre' + load
   claims these ids before Vite's own asset handling in either instance
   (verified against vite 8.0.16), answers with a module exporting the
   published URL, and notes the file (internal/source/imported-file.ts), which puts it in
   the model of the site (internal/site/site-model.ts). The published file is a byte
   copy, no transform, which is what keeps a gif byte-identical. A font that a stylesheet
   refers to doesn't come through here, because Vite never asks a plugin for that.

   A relative ref resolves literally first, then against the same position under
   out/asset-root/ (the mirrored store); both existing is ambiguous and fatal, neither is
   dangling and fatal, naming the importer both times.

   The default export of an image inlines as a data: URI under the consumer-project's
   inline limit (vite's own semantics, applied in
   dev too, where vite's build-only inlining would not); `url` always names an
   emitted file, because a real-URL position (og:image) cannot take a data: URI —
   an under-limit file is emitted regardless, so `url` cannot dangle.

   A file in public/ keeps its own address, so an import of one, as in
   `import logo from '/logo.svg'`, gives that and publishes nothing more. Vite would
   do the same, but for a small SVG, which it makes a data: URI on a page and not in
   a script (vite 8.0.16).

   Ids with a query (?url, ?raw) keep Vite's own handling, as isMdModuleId
   does for md. */
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { normalizePath, type Plugin } from 'vite';
import { contentTypeOf } from '#hardkopy/internal/source/content-type.ts';
import { isImage, isPublishedKind } from '#hardkopy/internal/source/file-kind.ts';
import { findImported, type ImportedFiles } from '#hardkopy/internal/source/imported-file.ts';

export function publishedKindPlugin(root: string, imported: ImportedFiles, prefix: string): Plugin {
  const show = (p: string): string => normalizePath(relative(root, p));
  let inlineLimit = 4096;

  const isInPublic = (path: string): boolean => path.startsWith('/') && existsSync(join(root, 'public', path));

  /** The address of a file in public/ stays as it is. Vite also takes '/' as the
      root of the project, or of the disk. A path that's none of these is refused
      here, because Vite doesn't refuse it on a page (vite 8.0.16), and nothing
      later knows the importer. */
  function resolveRooted(source: string, importer: string): string | null {
    if (isInPublic(source)) return source;
    if (source.startsWith('/@fs/') || existsSync(join(root, source)) || existsSync(source)) return null;
    throw new Error(
      `dangling ${kindName(source)} ref: ${source} from ${show(importer)} — tried public${source} and ${source.slice(1)}`,
    );
  }

  return {
    name: 'hardkopy-published-kind',
    enforce: 'pre',
    configResolved(config) {
      const limit = config.build.assetsInlineLimit;
      if (typeof limit === 'number') inlineLimit = limit;
    },
    async resolveId(source, importer) {
      if (importer === undefined || source.includes('?')) return null;
      if (!isPublishedKind(source)) return null;
      if (!normalizePath(importer).startsWith(`${normalizePath(root)}/`)) return null;
      if (source.startsWith('/')) return resolveRooted(source, importer);
      // An alias, or a file in a package, keeps Vite's handling.
      if (!source.startsWith('./') && !source.startsWith('../')) return null;
      const { found, tried } = await findImported(root, importer, source);
      if (found !== undefined) return found;
      throw new Error(
        `dangling ${kindName(source)} ref: ${source} from ${show(importer)} — tried ${tried.join(' and ')} (a dangling reference is fatal at build — goal.md)`,
      );
    },
    async load(id) {
      if (id.includes('?') || !isPublishedKind(id)) return null;
      if (isInPublic(id)) return publishedModule(prefix + id);
      const bytes = await readFile(id);
      const url = prefix + imported.add(id, bytes);
      const isInHtml = isImage(id) && bytes.length <= inlineLimit;
      return publishedModule(isInHtml ? `data:${contentTypeOf(id)};base64,${bytes.toString('base64')}` : url, url);
    },
  };
}

const kindName = (file: string): string => (isImage(file) ? 'image' : 'font');

const publishedModule = (value: string, url = value): string =>
  `export default ${JSON.stringify(value)};\nexport const url = ${JSON.stringify(url)};\n`;
