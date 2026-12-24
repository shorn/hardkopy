import { resolve } from 'node:path';
import { preview } from 'hardkopy/tooling/preview';
import { canonicalBase } from '#src/site.ts';

preview({ root: resolve(import.meta.dirname, '..'), canonicalBase });
