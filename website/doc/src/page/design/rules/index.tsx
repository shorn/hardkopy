import type { Metadata } from '#src/metadata.ts';
import Rules from './rules.md';

export const src = import.meta;

export const metadata: Metadata = {
  title: 'Rules',
  description: 'The constraints that Hardkopy and its consumer-projects obey, each with its reason.',
};

export { Rules as body };
