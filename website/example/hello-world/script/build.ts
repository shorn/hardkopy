import { resolve } from 'node:path';
import { build } from 'hardkopy/tooling/build';

/* Builds the HTML in out/site/, by calling Hardkopy. `npm run build` runs this
   file. */
await build({
  // The folder that package.json is in. The build output goes in out/site/ under it.
  root: resolve(import.meta.dirname, '..'),
  // The file that describes the site. This is a path and not an import, because
  // node can't load a .tsx file. Hardkopy loads it with Vite.
  sitemap: 'src/sitemap.tsx',
});
