import { resolve } from 'node:path';
import { build } from 'hardkopy/tooling/build';
import { canonicalBase, sitemap } from '#src/site.ts';

await build({ root: resolve(import.meta.dirname, '..'), sitemap, canonicalBase });
