import { resolve } from 'node:path';
import { preview } from 'hardkopy/tooling/preview';

preview({ root: resolve(import.meta.dirname, '..') });
