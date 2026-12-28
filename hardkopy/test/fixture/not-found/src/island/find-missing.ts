/* Enough to prove that the notFound page's own script compiles, ships and runs like any
   page's. */
import { browserFunction } from '#hardkopy/browser/browser-function.ts';

export const findMissing = browserFunction(import.meta, (island) => {
  island.dataset['found'] = 'true';
});
