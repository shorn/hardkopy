import type { Metadata } from '#src/metadata.ts';
import Vision from './vision.md';

export const src = import.meta;

export const metadata: Metadata = {
  title: 'Vision',
  description: 'Ideas that inform the design, and that nobody has committed to.',
};

export { Vision as body };
