/* Hardkopy's own Vite plugins. The host that renders the pages has all of them
   (internal/build/host.ts), and so does the build that compiles what a browser gets
   (internal/build/compile.ts), so an import means the same in both. */
import type { Plugin } from 'vite';
import { browserCodePlugin } from '#hardkopy/internal/browser/browser-code.ts';
import { browserEntryPlugin } from '#hardkopy/internal/browser/browser-entry.ts';
import { malformedUrlPlugin } from '#hardkopy/internal/check/check-stylesheet.ts';
import type { ImportedFiles } from '#hardkopy/internal/source/imported-file.ts';
import { ownReactPlugin } from '#hardkopy/internal/build/own-react.ts';
import type { PageAddresses } from '#hardkopy/internal/site/page-address.ts';
import { publicFilePlugin } from '#hardkopy/internal/source/public-file.ts';
import { publishedKindPlugin } from '#hardkopy/internal/source/published-kind.ts';
import { stylesheetModulePlugin } from '#hardkopy/internal/source/stylesheet-module.ts';
import { publishAsIsPlugin, unknownKindPlugins } from '#hardkopy/internal/source/unknown-kind.ts';

/** `imported` is filled as modules are loaded, and `pages` once the sitemap is. */
export const hardkopyPlugins = (
  root: string,
  prefix: string,
  imported: ImportedFiles,
  pages: PageAddresses,
): Plugin[] => [
  browserEntryPlugin(root),
  ...ownReactPlugin(root),
  // Before the next ones, because a file in public/ keeps its address.
  publicFilePlugin(root, prefix),
  stylesheetModulePlugin(),
  publishedKindPlugin(root, imported, prefix),
  ...unknownKindPlugins(root, imported, prefix),
  publishAsIsPlugin(imported),
  browserCodePlugin(root, pages),
  malformedUrlPlugin(root),
];
