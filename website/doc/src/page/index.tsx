import type { Metadata } from '#src/metadata.ts';
import Home from './home.md';

export const src = import.meta;

export const metadata: Metadata = {
  title: 'Hardkopy',
  description: 'Glue code for making a static website out of the tools that TypeScript already has.',
};

export { Home as body };
