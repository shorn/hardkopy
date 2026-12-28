/* A sketch, and not a design: Hardkopy can't build this. It's here to find out how a site's
   code should read (/doc/ai/temp/shorn/build-and-browser/principles.md).

   What the menu does in the reader's browser. Its HTML is in Menu.tsx. */
import { browserFunction } from 'hardkopy/browser/browser-function';

/** Adds the button that opens and closes the links. global.css only shows it on a small screen,
    and only hides the links there if the button is on the page. */
export const setUpMenu = browserFunction(import.meta, (island) => {
  const links = island.querySelector('.menu-links');
  if (!links) throw new Error('the menu needs an element with the class menu-links');

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'menu-button';
  button.textContent = 'Menu';
  button.ariaExpanded = 'false';

  button.addEventListener('click', () => {
    const isOpen = links.classList.toggle('open');
    button.ariaExpanded = String(isOpen);
    button.textContent = isOpen ? 'Close' : 'Menu';
  });

  links.before(button);
});
