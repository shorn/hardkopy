import type { Metadata } from '#src/metadata.ts';
import Limitations from './limitations.md';

export const src = import.meta;

export const metadata: Metadata = {
  title: 'Limitations',
  description: "What Hardkopy doesn't do, and what it assumes about your site.",
  searchTerms: ['tables', 'webp', 'jpeg', 'rss', 'trailing slash'],
};

export { Limitations as body };
