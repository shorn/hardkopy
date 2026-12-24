import type { Metadata } from '#src/metadata.ts';
import Home from './home.md';

export const src = import.meta;

export const metadata: Metadata = {
  title: 'Hardkopy',
  description: 'Shims that let tsc, Vite and node compile a typed program to a static website.',
};

export { Home as body };
