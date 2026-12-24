/* Loads, on a click, what only a script knows the URL of:
   - an asset, and a module with a stylesheet of its own. The bundler writes
     their URLs into the script. ?no-inline keeps the small svg a file instead
     of a data: URI
   - a public/ file, whose URL the script puts together itself */
import type { Activate } from '#hardkopy/browser/activate.ts';
import markUrl from './mark.svg?no-inline';

const imageUrls = [markUrl, `${import.meta.env.BASE_URL}icon.svg`];

export const activateWidget: Activate = (el) => {
  const button = el.querySelector('button');
  button?.addEventListener('click', async () => {
    for (const url of imageUrls) {
      const image = new Image();
      image.src = url;
      await image.decode(); // rejects when the image doesn't load
    }
    const { text } = await import('./late.ts');
    button.textContent = text;
  });
};
