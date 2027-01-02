/* The files that the site has a type for already, as in `declare module '*.yaml'`, because a
   plugin of its own makes something of them. TypeScript would take a sidecar
   (internal/source/sidecar.ts) over that, so they don't get one.

   This reads the text, because Hardkopy doesn't use the API of the site's TypeScript
   (internal/build/check-types.ts). */
import { existsSync, readFileSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { isFile } from '#hardkopy/internal/source/public-file.ts';

/** Returns what answers it for a file. */
export async function filesTypedBySite(root: string): Promise<(file: string) => boolean> {
  const config = await readFile(join(root, 'tsconfig.json'), 'utf8').catch(() => '');
  const [, types = ''] = /"types"\s*:\s*\[([^\]]*)\]/.exec(config) ?? [];
  const inConfig = [...types.matchAll(/"([^"]+)"/g)].flatMap(([, name = '']) => typesOfPackage(root, name));
  // A Set also goes through what's added to it on the way.
  const all = new Set([...(await ownDeclarations(root)), ...inConfig]);
  const endings: string[] = [];
  for (const file of all) {
    const text = readFileSync(file, 'utf8');
    for (const [, ending = ''] of text.matchAll(/^\s*declare\s+module\s+["']\*(\.[^"'*?]+)["']/gm)) endings.push(ending.toLowerCase());
    for (const [, path = ''] of text.matchAll(/^\s*\/\/\/\s*<reference\s+path=["']([^"']+)["']/gm)) {
      if (isFile(resolve(dirname(file), path))) all.add(resolve(dirname(file), path));
    }
    for (const [, name = ''] of text.matchAll(/^\s*(?:\/\/\/\s*<reference\s+types=|import\s+)["']([^"'.][^"']*)["']/gm)) {
      for (const it of typesOfPackage(dirname(file), name)) all.add(it);
    }
  }
  return (file) => endings.some((ending) => file.toLowerCase().endsWith(ending));
}

/** The site's own `.d.ts` files, wherever its tsconfig.json has them. */
async function ownDeclarations(root: string): Promise<string[]> {
  const entries = await readdir(root, { withFileTypes: true });
  const folders = entries.filter((it) => it.isDirectory() && !/^(?:\.|node_modules$|out$|public$)/.test(it.name));
  const inFolders = await Promise.all(
    folders.map(({ name }) => readdir(join(root, name), { withFileTypes: true, recursive: true })),
  );
  return [...entries, ...inFolders.flat()]
    .filter((it) => it.isFile() && it.name.endsWith('.d.ts') && !/[\\/]node_modules(?:[\\/]|$)/.test(it.parentPath))
    .map((it) => join(it.parentPath, it.name));
}

/** The file that has the types of a package, or of a part of one, as in 'yaml-plugin/modules'.

    Those of Vite itself don't count. They say that a `.webm` is an address, and that's only so
    in a site that Vite builds by itself. */
function typesOfPackage(from: string, name: string): string[] {
  const [, packageName = '', part = ''] = /^((?:@[^/]+\/)?[^/]+)\/?(.*)$/.exec(name) ?? [];
  if (packageName === 'vite') return [];
  const folder = foldersAbove(from)
    .flatMap((it) => [join(it, 'node_modules', packageName), join(it, 'node_modules/@types', packageName)])
    .find((it) => existsSync(join(it, 'package.json')));
  if (folder === undefined) return [];
  const manifest = JSON.parse(readFileSync(join(folder, 'package.json'), 'utf8')) as Record<string, unknown>;
  const exported = (manifest['exports'] as Record<string, unknown> | undefined)?.[part === '' ? '.' : `./${part}`];
  const named = part === '' ? [manifest['types'], manifest['typings'], 'index.d.ts'] : [part, `${part}.d.ts`, `${part}/index.d.ts`];
  const found = [...pathsIn(exported), ...named]
    .filter((it) => typeof it === 'string')
    .map((it) => join(folder, it))
    .find((it) => it.endsWith('.d.ts') && isFile(it));
  return found === undefined ? [] : [found];
}

/** Every path in a part of a package.json's `exports`, whatever its conditions. */
const pathsIn = (exported: unknown): unknown[] =>
  typeof exported === 'object' && exported !== null ? Object.values(exported).flatMap(pathsIn) : [exported];

const foldersAbove = (folder: string): string[] =>
  dirname(folder) === folder ? [folder] : [folder, ...foldersAbove(dirname(folder))];
