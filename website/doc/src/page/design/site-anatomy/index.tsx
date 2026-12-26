import type { Metadata } from '#src/metadata.ts';
import SiteAnatomy from './site-anatomy.md';

export const src = import.meta;

export const metadata: Metadata = {
  title: 'Site anatomy',
  description: 'How a consumer-project installs Hardkopy, and how its files are laid out.',
};

export { SiteAnatomy as body };
