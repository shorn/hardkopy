/* Code for the browser can't import what only works in the build: a module of node's, a part of
   Hardkopy, or a page. What it needs from any of them is worked out on the page, and given to
   the island as props.

   Without this, nobody would know before a reader does. Vite would put an empty module in the
   place of node's, or publish a part of Hardkopy that crashes in a browser (vite 8.0.16).
   And a page would be sent to the reader with everything that it imports. */
import { isBuiltin } from 'node:module';
import { relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizePath, type Plugin } from 'vite';
import type { PageAddresses } from '#hardkopy/internal/site/page-address.ts';

/** The folders of Hardkopy that only work in the build. */
const buildOnly = ['build-library', 'declaration', 'tooling'].map((folder) =>
  normalizePath(fileURLToPath(new URL(`../../${folder}/`, import.meta.url))),
);

const asProps = 'use it while the page is built, and give the island what it needs as props';

export function browserCodePlugin(root: string, pages: PageAddresses): Plugin {
  const show = (file: string): string => normalizePath(relative(root, file));
  return {
    name: 'hardkopy-browser-code',
    enforce: 'pre',
    applyToEnvironment: ({ name }) => name === 'client',
    async resolveId(source, importer) {
      const from = importer?.split('?')[0];
      // What a package imports is up to the package.
      if (from === undefined || from.includes('/node_modules/')) return null;
      const found = await this.resolve(source, importer, { skipSelf: true });
      const id = found?.id ?? '';
      const file = id.split('?')[0] ?? id;
      const imports = `${show(from)} runs in the browser, and it imports`;
      if (isBuiltin(source) && (source.startsWith('node:') || id.startsWith('__vite-browser-external'))) {
        throw new Error(`${imports} ${source}, which only exists in the build — ${asProps}`);
      }
      if (buildOnly.some((folder) => id.startsWith(folder))) {
        throw new Error(`${imports} ${source}, which only works in the build — ${asProps}`);
      }
      if (pages.of(file) !== undefined) {
        throw new Error(
          `${imports} ${show(file)}, which is a page. A page's own file never goes to the browser — to link to the page, ` +
            'call routeTo where the island is, and give the island the address as a prop. For anything else, put what both ' +
            'need in another file',
        );
      }
      return found;
    },
  };
}
