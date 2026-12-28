/* A sketch, and not a design: Hardkopy can't build this. It's here to find out how a site's
   code should read (/doc/ai/temp/shorn/build-and-browser/principles.md). */
import type { Metadata } from '#src/metadata.ts';

export interface SearchablePage {
  address: string;
  title: string;
  /** Everything that a search looks through, the title included. */
  searchedText: string;
}

export const textIn = ({ title, description, searchTerms = [] }: Metadata): string =>
  [title, description, ...searchTerms].join(' ');
