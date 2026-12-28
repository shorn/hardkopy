import type { Metadata } from './metadata.ts';

export const src = import.meta;

export const metadata: Metadata = { title: 'Two' };

export const body = () => <h1 id="top">Two</h1>;
