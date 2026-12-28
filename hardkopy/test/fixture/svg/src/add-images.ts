/* A script that imports SVGs, so Vite meets them too. */
import { browserFunction } from '#hardkopy/browser/browser-function.ts';
import inPublic from '/in-public.svg';
import big from './big.svg';

export const addImages = browserFunction(import.meta, (island) => {
  for (const [alt, src] of [
    ['from a script', big],
    ['from public/', inPublic],
  ] as const) {
    const image = document.createElement('img');
    image.alt = alt;
    image.src = src;
    island.append(image);
  }
});
