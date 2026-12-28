/* A sketch, and not a design: Hardkopy can't build this. It's here to find out how a site's
   code should read (/doc/ai/temp/shorn/build-and-browser/principles.md).

   An optional extra: the search box works without it. It's here for the idea of a script that
   downloads something only when it's needed.

   The whole text of every page. It's a file of its own, because it's too big to be part of each
   page, and most readers never need it. */
import { builtFile, type FinishedPage } from 'hardkopy/declaration/built-file';
import type { Metadata } from '#src/metadata.ts';
import { textIn, type SearchablePage } from './searchable-page.ts';

export const fullSearchIndex = builtFile(
  'full-search-index.json',
  (pages: readonly FinishedPage<Metadata>[]) =>
    pages.map(({ address, metadata, text }): SearchablePage => ({
      address,
      title: metadata.title,
      searchedText: `${textIn(metadata)} ${text}`,
    })),
);
