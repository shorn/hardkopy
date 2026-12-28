/* What a browser may get of a site's code, for the build and for dev.

   - A page's own file never goes to the browser. Code that imports one, to link to it with
     routeTo, gets a stand-in that only has the page's address.
   - Code for the browser can't import what only works in the build. Vite would put an empty
     module in its place, or a part of Hardkopy that crashes there, and nobody would know
     before a reader does (vite 8.0.16). */
import { readFile } from 'node:fs/promises';
import { isBuiltin } from 'node:module';
import { relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizePath, transformWithOxc, type Plugin, type Rolldown } from 'vite';
import type { PageAddress, PageAddresses } from '#hardkopy/internal/page-address.ts';

/** The folders of Hardkopy that only work in the build. */
const buildOnly = ['build-library', 'declaration', 'tooling'].map((folder) =>
  normalizePath(fileURLToPath(new URL(`../${folder}/`, import.meta.url))),
);

export function browserCodePlugin(root: string, pages: PageAddresses): Plugin {
  const show = (file: string): string => normalizePath(relative(root, file));
  const isOwnFile = (file: string): boolean => !file.includes('/node_modules/');
  return {
    name: 'hardkopy-browser-code',
    enforce: 'pre',
    applyToEnvironment: ({ name }) => name === 'client',
    async resolveId(source, importer) {
      const from = importer?.split('?')[0];
      // What a package imports is up to the package.
      if (from === undefined || !isOwnFile(from)) return null;
      const found = await this.resolve(source, importer, { skipSelf: true });
      const id = found?.id ?? '';
      if (isBuiltin(source) && (source.startsWith('node:') || id.startsWith('__vite-browser-external'))) {
        throw new Error(
          `${show(from)} runs in the browser, and it imports ${source}, which only exists in the build — ` +
            'use it while the page is built, and give the island what it needs as props',
        );
      }
      if (buildOnly.some((folder) => id.startsWith(folder))) {
        throw new Error(`${show(from)} runs in the browser, and it imports ${source}, which only works in the build`);
      }
      return found;
    },
    async load(id) {
      const file = fileOfId(id);
      const page = pages.of(file);
      if (page === undefined) return null;
      if (page.address === undefined) {
        throw new Error(`code that runs in the browser imports ${show(file)}, which has no address: ${page.problem}`);
      }
      const parsed = await parseFile(this, file, await readFile(file, 'utf8'));
      return standInFor(exportsOfMeta(parsed), page);
    },
    async transform(code, id) {
      const file = fileOfId(id);
      if (!/\.[jt]sx?$/.test(file) || pages.of(file) !== undefined || !isOwnFile(file)) return null;
      const parsed = await parseFile(this, file, code);
      const [name] = exportsOfMeta(parsed);
      if (name !== undefined) {
        throw new Error(
          `${show(file)} says that it's a page, with ${name} = import.meta, and code that runs in the browser ` +
            'imports it — list it in the sitemap, or import something else',
        );
      }
      for (const { from, names } of importsIn(parsed)) {
        const page = fileOfId((await this.resolve(from, id))?.id ?? '');
        if (pages.of(page) === undefined) continue;
        const given = exportsOfMeta(await parseFile(this, page, await readFile(page, 'utf8')));
        const missing = names.filter((it) => !given.includes(it));
        if (missing.length === 0) continue;
        throw new Error(
          `${show(file)} runs in the browser, and it imports ${missing.join(' and ')} from ${show(page)}. That's a page's ` +
            "own file, and a browser only gets the page's address — put what both need in another file",
        );
      }
      return null;
    },
  };
}

/** Without a query, which Vite can add. */
const fileOfId = (id: string): string => id.split('?')[0] ?? id;

/** A module without its types, so that what only imports a type isn't in it. */
const parseFile = async (parser: Pick<Rolldown.PluginContext, 'parse'>, file: string, source: string): Promise<Program> =>
  parser.parse((await transformWithOxc(source, file)).code) as Program;

/** Only what a page exports to say which file it is. */
const standInFor = (names: readonly string[], page: PageAddress): string =>
  names.map((name) => `export const ${name} = ${JSON.stringify({ hardkopyPage: page })};\n`).join('') || 'export {};\n';

/** What's used here of a parsed module, in the form that the parser has it (ESTree). */
interface Program {
  body: readonly Statement[];
}
interface Statement {
  type: string;
  declaration?: { declarations?: readonly { id: { name: string }; init: { type: string } | null }[] } | null;
  source?: { value: string } | null;
  specifiers?: readonly { type: string; imported?: { name: string } }[];
}

/** The names that a module exports `import.meta` itself by, as in
    `export const src = import.meta;`. */
const exportsOfMeta = ({ body }: Program): string[] =>
  body
    .filter(({ type }) => type === 'ExportNamedDeclaration')
    .flatMap(({ declaration }) => declaration?.declarations ?? [])
    .filter(({ init }) => init?.type === 'MetaProperty')
    .map(({ id }) => id.name);

/** What a module imports. */
const importsIn = ({ body }: Program): { from: string; names: string[] }[] =>
  body
    .filter(({ type }) => type === 'ImportDeclaration')
    .map(({ source, specifiers = [] }) => ({
      from: source?.value ?? '',
      names: specifiers.map(({ type, imported }) => imported?.name ?? (type === 'ImportDefaultSpecifier' ? 'default' : '*')),
    }));
