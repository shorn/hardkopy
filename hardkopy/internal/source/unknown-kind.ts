/* What an import of a file of an unknown file-kind gives: an ImportedFile, which only
   publishAsIs() can make an address of. A plugin of the site's comes first. If one of those
   makes something of the file, as a Vue plugin does of a `.vue`, this leaves the file alone.

   Vite itself would take a `.webm` for something to publish, and a `.dwg` for JavaScript
   (vite 8.0.16). */
import { readFile } from 'node:fs/promises';
import { normalizePath, type Plugin } from 'vite';
import type { ImportedFile } from '#hardkopy/declaration/imported-file.ts';
import { passedToPublishAsIs, programOf } from '#hardkopy/internal/source/code-reference.ts';
import { fileKindOf, hasQuery, isKnownKind } from '#hardkopy/internal/source/file-kind.ts';
import { addressFor, findImported, type ImportedFiles } from '#hardkopy/internal/source/imported-file.ts';
import { isFile, pathInPublic } from '#hardkopy/internal/source/public-file.ts';
import { isOfSite } from '#hardkopy/internal/source/site-file.ts';

/** What the site gets has its address too, and the type of ImportedFile doesn't say so, because
    an address that isn't passed to publishAsIs() leads nowhere. */
export type AddressedFile = ImportedFile & { readonly address: string };

export function unknownKindPlugins(root: string, imported: ImportedFiles, prefix: string): Plugin[] {
  let isVitesAsset = (_file: string): boolean => false;

  /** The file that a module is, if Hardkopy doesn't know its kind. A query can be a plugin's, as in
      './talk.vtt?cues', so that doesn't say anything. One of Vite's own does. */
  const unknownFile = (id: string): string | undefined => {
    const [file = '', query = ''] = id.split('?');
    const isUnknown =
      !id.startsWith('\0') &&
      !hasQuery(query, 'raw', 'url', 'inline', 'no-inline', 'init', 'worker', 'sharedworker', 'worker_file') &&
      fileKindOf(file) !== '' &&
      !isKnownKind(file) &&
      isOfSite(root, file) &&
      pathInPublic(root, file) === undefined &&
      isFile(file);
    return isUnknown ? file : undefined;
  };

  const moduleOf = (file: string, bytes: Buffer): string => {
    const value: AddressedFile = { kind: 'imported-file', address: prefix + addressFor(file, bytes) };
    return `export default ${JSON.stringify(value)};\n`;
  };

  return [
    {
      name: 'hardkopy-unknown-asset',
      enforce: 'pre',
      configResolved(config) {
        isVitesAsset = config.assetsInclude;
      },
      async resolveId(source, importer) {
        if (importer === undefined || source.includes('?') || !/^\.\.?\//.test(source) || isKnownKind(source)) return null;
        const from = normalizePath(importer.split('?')[0]!);
        if (!isOfSite(root, from)) return null;
        const { found } = await findImported(root, from, source);
        // Vite finds the ones in src/, and so can a plugin of the site's.
        return found?.startsWith(`${normalizePath(root)}/out/asset-root/`) ? found : null;
      },
      // Before Vite, which would publish it. A plugin of the site's can still change what this gives.
      async load(id) {
        const file = unknownFile(id);
        if (file === undefined || !isVitesAsset(file)) return null;
        return { code: moduleOf(file, await readFile(file)), moduleType: 'js' as const, map: null };
      },
    },
    {
      // Last, so that the module only still is what it was loaded as if nothing else knew what to do
      // with the file.
      name: 'hardkopy-unknown-code',
      enforce: 'post',
      async load(id) {
        const file = unknownFile(id);
        return file === undefined ? null : { code: await readFile(file, 'utf8'), moduleType: 'js' as const };
      },
      async transform(code, id) {
        const file = unknownFile(id);
        if (file === undefined) return null;
        const bytes = await readFile(file);
        const loadedAs = isVitesAsset(file) ? moduleOf(file, bytes) : bytes.toString('utf8');
        if (code !== loadedAs) return null;
        imported.addUnknown(file, bytes);
        return { code: moduleOf(file, bytes), moduleType: 'js' as const, map: null };
      },
    },
  ];
}

/** Notes which files the site's code passes to publishAsIs(). It's read from the code, because
    a call in a component only runs once its page is rendered, and a link on another page can
    lead to the file. */
export const publishAsIsPlugin = (imported: ImportedFiles): Plugin => ({
  name: 'hardkopy-publish-as-is',
  applyToEnvironment: ({ name }) => name === 'ssr',
  async transform(code, id) {
    const sources = code.includes('publishAsIs') ? passedToPublishAsIs(programOf(this, code)) : [];
    const found = await Promise.all(sources.map((source) => this.resolve(source, id)));
    imported.setPublishedBy(id, found.flatMap((it) => it?.id ?? []));
    return null;
  },
});
