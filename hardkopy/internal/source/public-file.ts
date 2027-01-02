/* An import of a file in public/ gives the address that the file has on the site:

     import kopi from '#public/kopi.svg';

   It's one address everywhere: on a page, in an island's props and in a script. The name
   `#public/` isn't special. A site gives the folder that name in its package.json, and what
   counts is that the import leads to a file in public/. Markdown gives the path to the file
   (internal/source/md-transform.ts).

   An address with a query, such as ?raw, keeps Vite's own meaning. */
import { statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { normalizePath, type Plugin } from 'vite';

const ID = '\0hardkopy-public:';

/** The path in public/ of a file that's there, such as 'old/style.css'. Undefined for any
    other file. */
export function pathInPublic(root: string, file: string): string | undefined {
  const path = normalizePath(relative(resolve(root, 'public'), file));
  return path === '' || path.startsWith('..') || path.includes(':') ? undefined : path;
}

export const isFile = (path: string): boolean => statSync(path, { throwIfNoEntry: false })?.isFile() ?? false;

/** The absolute path of the file in public/ that a module stands for, by the module's id. An image
    there that's imported by its address, such as '/logo.svg', has that as its id. */
export function publicFileOfModule(root: string, id: string): string | undefined {
  if (!id.startsWith(ID) && !id.startsWith('/')) return undefined;
  const path = id.startsWith(ID) ? id.slice(ID.length, -'.js'.length) : id.split('?')[0]!;
  const file = normalizePath(join(root, 'public', path));
  return id.startsWith(ID) || isFile(file) ? file : undefined;
}

export function publicFilePlugin(root: string, prefix: string): Plugin {
  return {
    name: 'hardkopy-public-file',
    enforce: 'pre',
    async resolveId(source, importer) {
      if (importer === undefined || source.includes('?') || !/^[.#]/.test(source)) return null;
      const from = importer.split('?')[0]!;
      const file = source.startsWith('.')
        ? resolve(dirname(from), source)
        : (await this.resolve(source, importer, { skipSelf: true }))?.id;
      const path = file === undefined ? undefined : pathInPublic(root, file);
      if (path === undefined) return null;
      if (!isFile(resolve(root, 'public', path))) {
        throw new Error(`${normalizePath(relative(root, from))} imports ${source}, and there's no file at public/${path}`);
      }
      // The ending keeps Vite from reading a .css or .json file as one.
      return `${ID}${path}.js`;
    },
    load(id) {
      if (!id.startsWith(ID)) return null;
      return `export default ${JSON.stringify(`${prefix}/${id.slice(ID.length, -'.js'.length)}`)};\n`;
    },
  };
}
