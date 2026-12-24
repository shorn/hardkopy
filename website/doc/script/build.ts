import { resolve } from 'node:path';
import { build } from 'hardkopy/tooling/build';
import { canonicalBase, highlight, sitemap } from '#src/site.ts';

await build({ root: resolve(import.meta.dirname, '..'), sitemap, highlight, canonicalBase });
