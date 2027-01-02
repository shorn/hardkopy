/* Has Hardkopy's own code use the site's React. The two are the same package when npm
   installs Hardkopy. A site that links to a local Hardkopy folder, to work on Hardkopy, also
   has the React in that folder, and React breaks when one page mixes two copies.

   This is only about what Hardkopy's files import. Every other file gets the React that's
   installed for it, so two pages can use two versions. */
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizePath, type Plugin } from 'vite';

const ID = 'virtual:hardkopy-site-react:';
const ownFolder = normalizePath(fileURLToPath(new URL('../../', import.meta.url)));
/** What Hardkopy imports of React: 'react', 'react-dom/server' and so on. */
const reactName = /^react(?:-dom)?(?:\/[\w-]+)*$/;

export function ownReactPlugin(root: string): Plugin[] {
  const siteRequire = createRequire(join(root, 'package.json'));
  const siteReact = reactOf(siteRequire);
  if (siteReact === undefined || siteReact === reactOf(createRequire(import.meta.url))) return [];
  return [
    {
      name: 'hardkopy-own-react',
      enforce: 'pre',
      async resolveId(source, importer) {
        if (source.startsWith(ID)) return `\0${source}`;
        if (importer === undefined || !isOwn(importer) || !reactName.test(source)) return null;
        return this.resolve(source, join(root, 'package.json'), { skipSelf: true });
      },
      // Vite leaves an import of a package for node, and doesn't ask a plugin where it is
      // (vite 8.0.16). So in what node runs, the import gets another name.
      transform(code, id) {
        if (this.environment.name !== 'ssr' || !isOwn(id)) return null;
        const renamed = code.replace(/(\bfrom\s*)(["'])([^"']+)\2/g, (whole, from: string, _quote, name: string) =>
          reactName.test(name) ? `${from}${JSON.stringify(ID + name)}` : whole,
        );
        return renamed === code ? null : { code: renamed, map: null };
      },
      load(id) {
        if (!id.startsWith(`\0${ID}`)) return null;
        return reexport(siteRequire, join(root, 'package.json'), id.slice(ID.length + 1));
      },
    },
  ];
}

/** Undefined if there's none. The error for that import says so better than this could. */
function reactOf(require: NodeJS.Require): string | undefined {
  try {
    return require.resolve('react');
  } catch {
    return undefined;
  }
}

const isOwn = (id: string): boolean =>
  id.startsWith(ownFolder) && !id.slice(ownFolder.length).includes('node_modules/');

/** A module with everything that a package of React exports. */
function reexport(siteRequire: NodeJS.Require, from: string, name: string): string {
  const names = Object.keys(siteRequire(name) as object).filter((it) => /^\w+$/.test(it) && it !== 'default');
  return [
    "import { createRequire } from 'node:module';",
    `const all = createRequire(${JSON.stringify(from)})(${JSON.stringify(name)});`,
    'export default all;',
    ...names.map((it) => `export const ${it} = all.${it};`),
  ].join('\n');
}
