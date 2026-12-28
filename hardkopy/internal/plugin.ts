/* Hardkopy's own Vite plugins. The host that renders the pages has all of them
   (internal/host.ts), and so does the build that compiles what a browser gets
   (internal/compile.ts), so an import means the same in both. */
import type { Plugin } from 'vite';
import { browserCodePlugin } from '#hardkopy/internal/browser-code.ts';
import { browserEntryPlugin } from '#hardkopy/internal/browser-entry.ts';
import { malformedUrlPlugin } from '#hardkopy/internal/check-stylesheet.ts';
import { imageModulesPlugin, type ImageCollection } from '#hardkopy/internal/image-modules.ts';
import { ownReactPlugin } from '#hardkopy/internal/own-react.ts';
import type { PageAddresses } from '#hardkopy/internal/page-address.ts';
import { publicFilePlugin } from '#hardkopy/internal/public-file.ts';
import { stylesheetModulePlugin } from '#hardkopy/internal/stylesheet-module.ts';

/** `images` is filled as modules are loaded, and `pages` once the sitemap is. */
export const hardkopyPlugins = (
  root: string,
  prefix: string,
  images: ImageCollection,
  pages: PageAddresses,
): Plugin[] => [
  browserEntryPlugin(root),
  ...ownReactPlugin(root),
  // Before the images, because an image in public/ keeps its address.
  publicFilePlugin(root, prefix),
  stylesheetModulePlugin(),
  imageModulesPlugin(root, images, prefix),
  browserCodePlugin(root, pages),
  malformedUrlPlugin(root),
];
