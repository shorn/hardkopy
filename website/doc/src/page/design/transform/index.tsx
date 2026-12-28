import type { Metadata } from '#src/metadata.ts';
import Transform from './transform.md';

export const src = import.meta;

export const metadata: Metadata = {
  title: 'Transforms and checks',
  description: 'How a site changes every one of its pages, and looks for mistakes of its own in them.',
};

export { Transform as body };
