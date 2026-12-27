import type { Metadata } from '#src/metadata.ts';
import What from './what.md';

export const src = import.meta;

export const metadata: Metadata = {
  title: 'What is Hardkopy?',
  description: 'What Hardkopy does, a small example site, and when to use something else.',
};

export { What as body };
