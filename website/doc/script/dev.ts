import { resolve } from 'node:path';
import { dev } from 'hardkopy/tooling/dev';
import { canonicalBase, sitemap } from '#src/site.ts';

await dev({ root: resolve(import.meta.dirname, '..'), sitemap, canonicalBase });
