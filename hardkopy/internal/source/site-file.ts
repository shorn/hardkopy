/* Which files are the site's own. The others are those of npm packages and of Hardkopy, which a
   site-developer can't change. */
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizePath } from 'vite';
import { isFile } from '#hardkopy/internal/source/public-file.ts';

const ownFolders = ['browser', 'build-library', 'declaration', 'internal', 'tooling'].map((folder) =>
  normalizePath(fileURLToPath(new URL(`../../${folder}/`, import.meta.url))),
);

export const isInFolder = (folder: string, file: string): boolean =>
  file.startsWith(`${normalizePath(folder).replace(/\/$/, '')}/`);

/** `file` is an absolute path, or what a plugin calls a module that isn't a file. The site's own
    files can be outside its root.

    This leaves out markdown in an npm package too, so that doesn't belong to the page that
    imports it, and a link to it is refused. That's on purpose: hardly any site would have
    markdown there, so it isn't worth supporting. */
export function isOfSite(root: string, file: string): boolean {
  if (file.includes('/node_modules/') || ownFolders.some((folder) => file.startsWith(folder))) return false;
  return isInFolder(root, file) || (isFile(file) && !isOfLinkedPackage(root, file));
}

/** Whether a file belongs to a package that npm has put a link to in node_modules. Vite gives
    the file's real path, which doesn't say so (vite 8.0.16). */
function isOfLinkedPackage(root: string, file: string): boolean {
  const folder = foldersAbove(file).find((it) => existsSync(join(it, 'package.json')));
  if (folder === undefined || isInFolder(folder, normalizePath(root)) || folder === normalizePath(root)) return false;
  const { name } = JSON.parse(readFileSync(join(folder, 'package.json'), 'utf8')) as { name?: string };
  if (name === undefined) return false;
  return [root, ...foldersAbove(root)].some((it) => {
    const link = join(it, 'node_modules', name);
    return existsSync(link) && normalizePath(realpathSync(link)) === folder;
  });
}

/** From the nearest one to the top of the disk. */
function foldersAbove(path: string): string[] {
  const above = normalizePath(dirname(path));
  return above === normalizePath(path) ? [] : [above, ...foldersAbove(above)];
}
