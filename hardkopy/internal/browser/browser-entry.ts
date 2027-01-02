/* The script that <PageScript> puts on a page. A site's file only declares a starter
   (browser/create-island-starter.ts), because the build loads that file too and nothing
   may run there. What runs it is made here, as a module that isn't on the disk.

   Its id is the path of the starter's file plus a query, and not a name that starts with
   `\0`: Vite's manifest then has it under a name that can be worked out, dev serves it at
   that address, and a stack trace names a real file. */
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizePath, type Plugin } from 'vite';

const QUERY = '?hardkopy-starter=';
/** What dev's address of a file outside the root starts with (vite 8.0.16). */
const OUTSIDE_ROOT = '/@fs/';

/** The module that runs the starter which a file exports by this name. */
export const starterEntry = (file: string, exportName: string): string => `${file}${QUERY}${exportName}`;

/** What an island calls the starter that it belongs to. The starter's script has the same
    in it, and that's how it finds its islands. The script's address wouldn't do, because it
    can change on the way to the browser: dev adds a query to it after an edit. The hash is
    for two starters that two files export by one name. */
export function starterId(root: string, file: string, exportName: string): string {
  const path = normalizePath(relative(root, file));
  return `${exportName}-${createHash('sha256').update(path).digest('hex').slice(0, 8)}`;
}

/** Makes those modules, for the build and for dev. */
export function browserEntryPlugin(root: string): Plugin {
  return {
    name: 'hardkopy-browser-entry',
    resolveId(source) {
      const [path = '', exportName] = source.split(QUERY);
      return exportName === undefined ? null : starterEntry(fileAt(root, path), exportName);
    },
    load(id) {
      // Vite can add a query of its own.
      const [file = '', exportName] = id.split(/&|\?hardkopy-starter=/);
      return id.includes(QUERY) && exportName !== undefined ? entrySource(root, file, exportName) : null;
    },
  };
}

/** The file that a path means: a path on the disk in a build, and an address in dev. */
function fileAt(root: string, path: string): string {
  if (path.startsWith(OUTSIDE_ROOT)) {
    const file = path.slice(OUTSIDE_ROOT.length);
    return /^[a-z]:/i.test(file) ? file : `/${file}`;
  }
  const inRoot = join(root, path);
  return normalizePath(existsSync(inRoot) ? inRoot : path);
}

/** Hardkopy's own file is imported by its path, because this counts as a module of the
    site, where `#hardkopy/` names don't resolve. */
function entrySource(root: string, file: string, exportName: string): string {
  const startIslands = normalizePath(fileURLToPath(import.meta.resolve('#hardkopy/internal/browser/start-islands.ts')));
  const imported = exportName === 'default' ? 'default as starter' : `${exportName} as starter`;
  return (
    `import { ${imported} } from ${JSON.stringify(file)};\n` +
    `import { startIslands } from ${JSON.stringify(startIslands)};\n` +
    `startIslands(starter, ${JSON.stringify(starterId(root, file, exportName))});\n`
  );
}
