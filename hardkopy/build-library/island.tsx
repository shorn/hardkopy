/* A part of a page that a reader's browser does something with:

     <Island startedBy={islandStarter} on={pageScriptStart} runInBrowser={setUpMenu}>
       <ul>…</ul>
     </Island>
     <PageScript src={islandStarter} />

   What's inside the tags is on the page for everybody, also without JavaScript. It's
   rendered along with the rest of the page, and treated like the rest of the page. If the
   browser needs HTML that a function made, such as a framework's own, that's a
   <FunctionRenderedIsland> (function-rendered-island.tsx). */
import type { ReactNode } from 'react';
import type { BrowserFunction, NoProps } from '#hardkopy/browser/browser-function.ts';
import type { IslandStarter } from '#hardkopy/browser/create-island-starter.ts';
import { islandAttributes } from '#hardkopy/internal/browser/island-attribute.ts';

export type IslandProps<Event extends string, Props> = IslandStart<Event> & {
  /** What the browser does with the island. */
  runInBrowser: BrowserFunction<Props>;
  children?: ReactNode;
} & PropsFor<Props>;

/** What says who starts an island, and when. */
export interface IslandStart<Event extends string> {
  /** The script that starts the island. The page has to have it, in a <PageScript>. */
  startedBy: IslandStarter<Event>;
  /** When the function runs: one of the events that the starter in `startedBy` has. */
  on: Event;
}

/** What the function gets as its second argument. It goes to the browser as JSON. */
export type PropsFor<Props> = keyof Props extends never
  ? { props?: never }
  : NoProps extends Props
    ? { props?: NoInfer<Props> }
    : { props: NoInfer<Props> };

/** A part of a page that the browser does something with. You write its HTML between the
    tags, and say which function runs in the browser, and when. */
export const Island = <Event extends string, Props>(given: IslandProps<Event, Props>) => (
  <div {...islandAttributes(given, '<Island>')}>{given.children}</div>
);
