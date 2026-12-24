import type { Metadata } from '#src/metadata.ts';
import WebsiteLifecycle from './website-lifecycle.md';

export const src = import.meta;

export const metadata: Metadata = {
  title: 'Website lifecycle',
  description: 'How a website comes to exist, from its source to what a visitor gets.',
};

export { WebsiteLifecycle as body };
