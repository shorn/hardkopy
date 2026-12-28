/* The chrome island's behavior: framework-free, like the real site's menu.
   The toggled attribute is the activation witness — the markup ships either
   way, so only a state change proves the site bundle ran. */
import type { Activate } from '#hardkopy/browser/activate.ts';

export const activateChrome: Activate = (el) => {
  const button = el.querySelector('button');
  if (!button) return;
  button.addEventListener('click', () => {
    el.dataset['open'] = el.dataset['open'] === 'true' ? 'false' : 'true';
  });
};
