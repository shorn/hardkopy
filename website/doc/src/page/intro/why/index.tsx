import type { Metadata } from '#src/metadata.ts';
import Why from './why.md';

export const src = import.meta;

export const metadata: Metadata = {
  title: 'Why I wrote Hardkopy',
  description: 'Why Hardkopy exists, when Next.js and Astro already do.',
};

export { Why as body };
