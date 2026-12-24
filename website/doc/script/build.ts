import { resolve } from 'node:path';
import { build } from 'hardkopy/tooling/build';
import { highlight, sitemap } from '#src/site.ts';

await build({ root: resolve(import.meta.dirname, '..'), sitemap, highlight });
