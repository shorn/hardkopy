import type { Metadata } from '#src/metadata.ts';
import Design from './design.md';

export const src = import.meta;

export const metadata: Metadata = {
  title: 'Design overview',
  description: 'How Hardkopy is put together, and where each part of the design is described.',
};

export { Design as body };
