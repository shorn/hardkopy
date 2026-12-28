/* For a site that wants to start an island at an event that Hardkopy doesn't have:

     export const siteStarter = createIslandStarter(import.meta, {
       ...islandEvents,
       clicked: (island, start) => island.addEventListener('click', start, { once: true }),
     });

   A page then has startedBy={siteStarter} on its islands, and
   <PageScript src={siteStarter} />. */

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

/** The events that islandStarter has. */
export const islandEvents = {
  /** As soon as the script that <PageScript> puts on the page starts. The browser has read
      the page's HTML by then, and may still be loading its images. */
  pageScriptStart: (_island, start) => start(),

  /** The first time that part of the island is on the screen. That's straight away for an
      island that's there when the page opens. */
  visible: (island, start) => {
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some(({ isIntersecting }) => isIntersecting)) return;
      observer.disconnect();
      start();
    });
    observer.observe(island);
  },
} satisfies Record<string, IslandEventListener>;
