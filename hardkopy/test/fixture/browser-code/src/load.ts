import { browserFunction } from '#hardkopy/browser/browser-function.ts';
import word from './word.ts';
import './load.css';

/** Shows its props, one of which is a page's address, and code and data that it downloads
    later. */
export const load = browserFunction<{ quoted: string; otherPage: string }>(import.meta, async (island, { quoted, otherPage }) => {
  const { later } = await import('./later.ts');
  const { said } = (await (await fetch(word)).json()) as { said: string };
  const shown = document.createElement('p');
  shown.className = 'loaded';
  shown.textContent = [quoted, later, said, otherPage].join(' | ');
  island.replaceChildren(shown);
});

export const fail = browserFunction(import.meta, () => {
  throw new Error('a mistake');
});

export const failLater = browserFunction(import.meta, async () => {
  await Promise.resolve();
  throw new Error('a later mistake');
});
