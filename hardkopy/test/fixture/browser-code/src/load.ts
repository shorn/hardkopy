import { browserFunction } from '#hardkopy/browser/browser-function.ts';
import { routeTo } from '#hardkopy/anywhere/route.ts';
import word from './word.ts';
import { src as other } from './other.tsx';
import './load.css';

/** Shows its prop, code and data that it downloads later, and the address of a page. */
export const load = browserFunction<{ quoted: string }>(import.meta, async (island, { quoted }) => {
  const { later } = await import('./later.ts');
  const { said } = (await (await fetch(word)).json()) as { said: string };
  const shown = document.createElement('p');
  shown.className = 'loaded';
  shown.textContent = [quoted, later, said, routeTo(other)].join(' | ');
  island.replaceChildren(shown);
});

export const fail = browserFunction(import.meta, () => {
  throw new Error('a mistake');
});

export const failLater = browserFunction(import.meta, async () => {
  await Promise.resolve();
  throw new Error('a later mistake');
});
