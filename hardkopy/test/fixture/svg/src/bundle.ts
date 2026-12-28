/* A script that imports SVGs, so Vite meets them too. */
import { bundle } from '#hardkopy/declaration/bundle.ts';
import inPublic from '/in-public.svg';
import big from './big.svg';

function addImage(el: HTMLElement): void {
  for (const [alt, src] of [
    ['from a script', big],
    ['from public/', inPublic],
  ] as const) {
    const image = document.createElement('img');
    image.alt = alt;
    image.src = src;
    el.append(image);
  }
}

export default bundle(import.meta, { AddImage: addImage });
