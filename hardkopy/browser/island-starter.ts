/* The starter that Hardkopy supplies. It's in a file of its own, so that a site with its
   own starter (create-island-starter.ts) doesn't publish this one too. */
import {
  createIslandStarter,
  islandEvents,
  type IslandStarter,
} from '#hardkopy/browser/create-island-starter.ts';

// So that a page can import them along with the starter.
export { pageScriptStart, visible } from '#hardkopy/browser/create-island-starter.ts';

/** When an island can start. */
export type IslandEvent = keyof typeof islandEvents;

/** The script that starts a page's islands. Each island on a page names it, and the page
    has it: <PageScript src={islandStarter} />. */
export const islandStarter: IslandStarter<IslandEvent> = createIslandStarter(import.meta, islandEvents);
