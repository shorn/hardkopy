import type { Metadata } from '#src/metadata.ts';
import Lifecycle from './lifecycle.md';

export const src = import.meta;

export const metadata: Metadata = {
  title: 'Build lifecycle',
  description: 'The phases of a build, the workflows that run them, and what makes a build fail.',
};

export { Lifecycle as body };
