import type { Metadata } from '#src/metadata.ts';
import OutputFormat from './output-format.md';

export const src = import.meta;

export const metadata: Metadata = {
  title: 'Output format',
  description: 'What the build output is, and why.',
};

export { OutputFormat as body };
