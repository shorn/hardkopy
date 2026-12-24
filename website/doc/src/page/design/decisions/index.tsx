import type { Metadata } from '#src/metadata.ts';
import Decisions from './decisions.md';

export const src = import.meta;

export const metadata: Metadata = {
  title: 'Decisions',
  description: 'The alternatives that were considered and rejected, and why.',
};

export { Decisions as body };
