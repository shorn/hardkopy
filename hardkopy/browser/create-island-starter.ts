/* For a site that wants to start an island at an event that Hardkopy doesn't have:

     // The reader clicked in the island.
     export const clicked = 'clicked';

     export const siteStarter = createIslandStarter(import.meta, {
       ...islandEvents,
       [clicked]: (island, start) => island.addEventListener('click', start, { once: true }),
     });

   A page then has startedBy={siteStarter} on={clicked} on its islands, and
   <PageScript src={siteStarter} />.

   An event is a const, so that somebody who reads the page can click on it and find out
   what it is. No editor that was tried does that for on="clicked" (IDEA, and the
   service of TypeScript 6.0.3 that VS Code uses). */

/** Runs in the browser once for each island. It calls `start` when the island's function
    has to run. */
export type IslandEventListener = (island: HTMLElement, start: () => void) => void;

/** The script that starts a page's islands, each at its own event. */
export interface IslandStarter<Event extends string> {
  readonly kind: 'islandStarter';
  /** The file that the starter is in, from import.meta. */
  readonly url: string;
  readonly events: Readonly<Record<Event, IslandEventListener>>;
}

/** Makes a starter with these events. Its file has to export what this returns. */
export const createIslandStarter = <Event extends string>(
  file: ImportMeta,
  events: Record<Event, IslandEventListener>,
): IslandStarter<Event> => ({ kind: 'islandStarter', url: file.url, events });

/** As soon as the script that <PageScript> puts on the page starts. The browser has read
    the page's HTML by then, and may still be loading its images. */
export const pageScriptStart = 'pageScriptStart';

/** The first time that part of the island is on the screen. That's straight away for an
    island that's there when the page opens. */
export const visible = 'visible';

/** The events that islandStarter has, each with the code that waits for it. */
export const islandEvents = {
  [pageScriptStart]: (_island, start) => start(),
  [visible]: (island, start) => {
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some(({ isIntersecting }) => isIntersecting)) return;
      observer.disconnect();
      start();
    });
    observer.observe(island);
  },
} satisfies Record<string, IslandEventListener>;
