import type { Metadata } from '#src/metadata.ts';
import Model from './model.md';

export const src = import.meta;

export const metadata: Metadata = {
  title: 'Model',
  description: 'The regions, the terminology, the declarations and the pack mechanism.',
};

export { Model as body };
