/* What the island in the header does, without a framework. The markup is there either way,
   so only the attribute that this changes proves that it ran. */
import { browserFunction } from '#hardkopy/browser/browser-function.ts';

export const toggleChrome = browserFunction(import.meta, (island) => {
  island.querySelector('button')?.addEventListener('click', () => {
    island.dataset['open'] = island.dataset['open'] === 'true' ? 'false' : 'true';
  });
});
