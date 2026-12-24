import type { Metadata } from '#src/metadata.ts';
import Alternatives from './alternatives.md';

export const src = import.meta;

export const metadata: Metadata = {
  title: 'Alternatives',
  description: 'Why Astro, Next.js and static site builders did not fit this project.',
};

export { Alternatives as body };
