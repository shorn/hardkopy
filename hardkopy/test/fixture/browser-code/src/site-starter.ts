import { createIslandStarter, islandEvents } from '#hardkopy/browser/create-island-starter.ts';

/** The reader clicked in the island. */
export const clicked = 'clicked';

export const siteStarter = createIslandStarter(import.meta, {
  ...islandEvents,
  [clicked]: (island, start) => island.addEventListener('click', start, { once: true }),
});
