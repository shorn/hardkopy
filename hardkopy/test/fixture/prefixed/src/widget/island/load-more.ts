/* Loads, on a click, what only a script knows the URL of:
   - an asset, and a module with a stylesheet of its own. Vite writes
     their URLs into the script. ?no-inline keeps the small svg a file instead
     of a data: URI
   - a public/ file, whose URL the script puts together itself

   It ends with a link to a page, whose file must not end up in the script. The import starts
   at the root because a fixture has no `#src/` of its own. */
import { browserFunction } from '#hardkopy/browser/browser-function.ts';
import { routeTo } from '#hardkopy/anywhere/route.ts';
import { src as help } from '/src/help/index.tsx';
import markUrl from './mark.svg?no-inline';

const imageUrls = [markUrl, `${import.meta.env.BASE_URL}icon.svg`];

export const loadMore = browserFunction(import.meta, (island) => {
  const button = island.querySelector('button');
  button?.addEventListener('click', async () => {
    for (const url of imageUrls) {
      const image = new Image();
      image.src = url;
      await image.decode(); // rejects when the image doesn't load
    }
    const { text } = await import('./late.ts');
    button.textContent = text;
    island.dataset['help'] = routeTo(help);
  });
});
