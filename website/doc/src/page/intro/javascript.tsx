import type { Metadata } from '#src/metadata.ts';
import Javascript from './javascript.md';

export const src = import.meta;

export const metadata: Metadata = {
  title: 'JavaScript in the browser',
  description: 'How to add a script, a library or a React component to a page.',
  searchTerms: ['island', 'React', 'hydration', 'Preact', 'fetch', 'analytics'],
};

export { Javascript as body };
