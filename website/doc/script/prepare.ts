import { resolve } from 'node:path';
import { prepare } from 'hardkopy/tooling/prepare';

await prepare({ root: resolve(import.meta.dirname, '..') });
