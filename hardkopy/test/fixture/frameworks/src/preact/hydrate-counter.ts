/* What a site writes for a framework that Hardkopy has never heard of. */
import { h, hydrate } from 'preact';
import { browserFunction } from '#hardkopy/browser/browser-function.ts';
import Counter from './Counter';

export const hydratePreactCounter = browserFunction<{ start: number }>(import.meta, (island, props) => {
  hydrate(h(Counter, props), island);
});
