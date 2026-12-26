/* Refuses an island that leads to code which only works while the site is being
   built: routeTo and markdown. Both look addresses up in the list of the site's
   pages, which a browser doesn't have, and they do it with node's modules and
   Vite. One import of a page's file is enough to get there, because the page's
   markdown comes along.

   So for a browser, a stand-in takes the place of that code. If the bundler puts
   one in a script of a pack with islands, the build refuses the pack, whether the
   island uses the code or not. That's what keeps the text of a draft out of a
   script, too. Two things aren't refused, because no browser runs them:
   - a pack without islands, which is only there for its styles. Its script isn't
     published (internal/bundle.ts)
   - an import that the bundler drops, such as one behind `import.meta.env.SSR`

   dev doesn't bundle. There the stand-in does nothing until something uses it, and
   then says on Vite's overlay what is wrong.

   Other code that only works in node isn't looked for. Many packages import a
   node module and get by without it in a browser. And a web worker isn't checked,
   because Vite makes a bundle of its own for it, without this plugin (vite 8.4.6).
   If one leads here, there are only Vite's warnings about node's modules. */
import { relative } from 'node:path';
import { normalizePath, type Plugin, type Rolldown } from 'vite';
import { isPackEntry } from '#hardkopy/internal/entries.ts';

/** What a site's file imports to get at build-only code. The tests' own sites
    import it from the source, which is the form with a `#`. */
const BUILD_ONLY = /^#?hardkopy\/build-library\/(markdown|route)(?:\.ts)?$/;

/** The ids of the stand-ins start with this, and end like the module's name. */
const STAND_IN = 'hardkopy-build-only:';

const ADVICE = 'use it in the page, and give the island the result as a prop';

/** React takes an island off the page when it fails, and only says so in the
    browser's console, so this shows the overlay. A web worker has no page to show
    it on. The first line is there so that the bundler never drops a stand-in that
    a script imports. */
const REFUSE = `globalThis.hardkopyBuildOnly = true;
const refuse = (what) => {
  const error = new Error(what + ' only works while the site is being built — ${ADVICE}');
  const Overlay = globalThis.customElements?.get('vite-error-overlay');
  if (Overlay && !document.querySelector('vite-error-overlay')) {
    document.body.append(new Overlay(error));
  }
  throw error;
};
`;

/** What md`` returns does nothing until React looks for what is in it, as with the
    real one, because a page can have a template at the top of its file. */
const MARKDOWN = `export const markdown = () => ({
  md: () => ({ [Symbol.iterator]: () => refuse('md') }),
  compileMd: () => () => refuse('compileMd'),
});
`;

const SOURCES: ReadonlyMap<string, string> = new Map([
  [`${STAND_IN}route`, `${REFUSE}export const routeTo = () => refuse('routeTo');\n`],
  [`${STAND_IN}markdown`, `${REFUSE}${MARKDOWN}`],
]);

/** Runs in the pack bundle and in dev, where the browser loads the same files
    one by one. */
export function buildOnlyCheckPlugin(root: string): Plugin {
  const nameOf = (id: string): string =>
    id.startsWith(STAND_IN)
      ? `hardkopy/build-library/${id.slice(STAND_IN.length)}`
      : // a pack's entry has the id of the pack, with a query (internal/entries.ts)
        normalizePath(relative(root, id.split('?')[0]!));

  return {
    name: 'hardkopy-build-only-check',
    // before Vite's own resolver, which would find the real module
    enforce: 'pre',
    applyToEnvironment: (environment) => environment.name === 'client',
    resolveId(source) {
      const module = BUILD_ONLY.exec(source)?.[1];
      return module === undefined ? null : `${STAND_IN}${module}`;
    },
    load(id) {
      const code = SOURCES.get(id);
      return code === undefined ? null : { code, moduleType: 'js' };
    },
    generateBundle(_options, bundle) {
      const importsOf = (id: string): readonly string[] => {
        const info = this.getModuleInfo(id);
        return info === null ? [] : [...info.importedIds, ...info.dynamicallyImportedIds];
      };
      const ways: string[] = [];
      for (const file of Object.values(bundle)) {
        if (file.type !== 'chunk' || !isPackEntry(file.facadeModuleId ?? '')) continue;
        const loaded = modulesLoadedBy(file, bundle);
        // a stand-in can also be in a script that this pack shares with one that
        // has no islands
        const way = shortestWay(
          file.facadeModuleId!,
          (id) => id.startsWith(STAND_IN),
          (id) => importsOf(id).filter((other) => loaded.has(other)),
        );
        if (way !== undefined) ways.push([...new Set(way.map(nameOf))].join(' → '));
      }
      if (ways.length === 0) return;
      throw new Error(
        `an island leads to code that only works while the site is being built — ${ADVICE}. ` +
          `If the island doesn't use it, give what it does use a file of its own:\n  ${ways.join('\n  ')}`,
      );
    },
  };
}

/** The modules in every script that a pack can load, at once or later. */
function modulesLoadedBy(entry: Rolldown.OutputChunk, bundle: Rolldown.OutputBundle): Set<string> {
  // a Set gives out what is added while it is being walked
  const chunks = new Set([entry]);
  for (const chunk of chunks) {
    for (const name of [...chunk.imports, ...chunk.dynamicImports]) {
      const next = bundle[name];
      if (next?.type === 'chunk') chunks.add(next);
    }
  }
  return new Set([...chunks].flatMap((chunk) => Object.keys(chunk.modules)));
}

/** The shortest way from a module to one that is wanted, both of them included. */
function shortestWay(
  from: string,
  isWanted: (id: string) => boolean,
  importsOf: (id: string) => readonly string[],
): string[] | undefined {
  const cameFrom = new Map<string, string | undefined>([[from, undefined]]);
  for (const at of cameFrom.keys()) {
    if (isWanted(at)) {
      const way: string[] = [];
      for (let id: string | undefined = at; id !== undefined; id = cameFrom.get(id)) way.unshift(id);
      return way;
    }
    for (const next of importsOf(at)) if (!cameFrom.has(next)) cameFrom.set(next, at);
  }
  return undefined;
}
