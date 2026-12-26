/* Refuses a pack that takes build-only code to the browser.

   routeTo and markdown look addresses up in the list of the site's pages, which
   exists only during the build, and they do it with node's modules and Vite.
   Without this check the bundler just warns, once for each node module that it
   can't provide (vite 8.0.16). The pack then fails while it loads, and none of
   its islands works, including the ones that never touch such code.

   The import that is wrong is often not the one in the island's own file. An
   island that imports a value from a page also gets that page's markdown. So the
   refusal names every file on the way there. */
import { normalizePath, type Plugin } from 'vite';
import { relative } from 'node:path';

/** What a site's file imports to get at build-only code. The tests' own sites
    import it from the source, which is the form with a `#`. */
const BUILD_ONLY = /^#?hardkopy\/build-library\/(?:markdown|route)(?:\.ts)?$/;

/** Runs in the pack bundle and in dev, where the browser loads the same files
    one by one. */
export function buildOnlyCheckPlugin(root: string): Plugin {
  /** Module → the module that first imported it, by id. */
  const importedBy = new Map<string, string>();

  /** The files from the pack down to this module, as paths in the site. */
  const wayTo = (id: string): string[] => {
    const ids = [id];
    for (let from = importedBy.get(id); from !== undefined; from = importedBy.get(from)) ids.unshift(from);
    // the first one is the entry that Hardkopy makes for the pack, whose id is
    // the pack's own with a query
    return [...new Set(ids.map((i) => normalizePath(relative(root, i.split('?')[0]!))))];
  };

  return {
    name: 'hardkopy-build-only-check',
    // before Vite's own resolver, which would answer first and end the search
    enforce: 'pre',
    async resolveId(source, importer, options) {
      if (this.environment.name !== 'client' || importer === undefined) return null;
      // in dev, the page that a pack's script is on, which is not one of its files
      if (importer.endsWith('.html')) return null;
      if (BUILD_ONLY.test(source)) {
        const way = [...wayTo(importer), source];
        throw new Error(
          `${way[0]} takes code to the browser that only works while the site is being built: ${way.join(' → ')} — use it in the page, and give the island the result as a prop`,
        );
      }
      // only the site's own files lead from one to another
      if (!/^[./#]/.test(source)) return null;
      const resolved = await this.resolve(source, importer, { ...options, skipSelf: true });
      if (resolved !== null && !importedBy.has(resolved.id)) importedBy.set(resolved.id, importer);
      return resolved;
    },
  };
}
