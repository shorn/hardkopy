import type { Metadata } from '#src/metadata.ts';
import Goal from './goal.md';

export const src = import.meta;

export const metadata: Metadata = {
  title: 'Goal',
  description: 'What Hardkopy is for, and the developer experience it must deliver.',
};

export { Goal as body };
