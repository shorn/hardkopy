/* A sketch, and not a design: Hardkopy can't build this. It's here to find out how a site's
   code should read (/doc/ai/temp/shorn/build-and-browser/principles.md).

   What the reader's browser does with the pictures in index.tsx. */
import { browserFunction } from 'hardkopy/browser/browser-function';

/** Replaces the row of pictures with one picture, and a button that shows the next. It takes
    the pictures from the page, so it needs no props. */
export const showOneAtATime = browserFunction(import.meta, (island) => {
  const pictures = [...island.querySelectorAll('img')];
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = 'Next picture';

  const showNext = () => {
    const picture = pictures.shift();
    if (!picture) return;
    pictures.push(picture);
    island.replaceChildren(picture, button);
  };

  button.addEventListener('click', showNext);
  showNext();
});
