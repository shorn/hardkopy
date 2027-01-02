/* What `import exampleCss from './example.css'` is while the site is loaded: which file it
   is, for a page or the sitemap to list (declaration/stylesheet.ts). What the stylesheet is
   made into is Vite's business, and only happens for one that's listed, or that browser
   code imports. */
import { pathToFileURL } from 'node:url';
import type { Plugin } from 'vite';
import type { Stylesheet } from '#hardkopy/declaration/stylesheet.ts';

const ID = '\0hardkopy-stylesheet:';

/** The stylesheet that a module of this kind stands for, by the module's id. */
export const stylesheetOfModule = (id: string): string | undefined =>
  id.startsWith(ID) ? id.slice(ID.length, -'.js'.length) : undefined;

export function stylesheetModulePlugin(): Plugin {
  return {
    name: 'hardkopy-stylesheet-module',
    enforce: 'pre',
    applyToEnvironment: ({ name }) => name === 'ssr',
    async resolveId(source, importer) {
      if (importer === undefined || !source.endsWith('.css')) return null;
      const found = await this.resolve(source, importer, { skipSelf: true });
      // The ending keeps Vite from reading this as css.
      return found === null || found.id.startsWith('\0') ? found : `${ID}${found.id}.js`;
    },
    load(id) {
      const stylesheet = stylesheetOfModule(id);
      if (stylesheet === undefined) return null;
      const url = pathToFileURL(stylesheet).href;
      return `export default ${JSON.stringify({ kind: 'stylesheet', url } satisfies Stylesheet)};\n`;
    },
  };
}
