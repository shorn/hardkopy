/* An island whose HTML is made by a function, and not written between the tags:

     <FunctionRenderedIsland
       startedBy={islandStarter}
       on={visible}
       props={{ start: 5 }}
       renderInBuild={renderWithReact(Counter)}
       runInBrowser={hydrateCounter}
     />

   Both functions get the same props. `renderInBuild` runs when the site is built, and
   `runInBrowser` runs in the reader's browser. That's what a framework needs to take over
   its own HTML, and it's also for a library that draws a chart in the build.

   The HTML goes on the page exactly as the function made it, because a framework can refuse
   HTML with as little as a space missing. So it's sealed (internal/page/page-tree.ts), and the
   site's transforms can't change it. */
import type { BrowserFunction, FunctionRenderedElement } from '#hardkopy/browser/browser-function.ts';
import type { IslandStart, PropsFor } from '#hardkopy/build-library/island.tsx';
import { islandAttributes } from '#hardkopy/internal/browser/island-attribute.ts';
import { SEALED_ATTRIBUTE } from '#hardkopy/internal/page/page-tree.ts';

export type FunctionRenderedIslandProps<Event extends string, Props> = IslandStart<Event> &
  RenderInBuild<Props> & {
    /** What the browser does with the island. */
    runInBrowser: BrowserFunction<Props, FunctionRenderedElement>;
  } & PropsFor<Props>;

/** A type of its own, because tsc can then say that it's missing. If it's beside
    `runInBrowser`, tsc complains about that one. */
interface RenderInBuild<Props> {
  /** Makes the island's HTML when the site is built, from the island's props. */
  renderInBuild: (props: Props) => string;
}

/** An island whose HTML is made by a function when the site is built, and not written
    between the tags. For a component that a framework hydrates, for example. */
export function FunctionRenderedIsland<Event extends string, Props>(given: FunctionRenderedIslandProps<Event, Props>) {
  const attributes = islandAttributes(given, '<FunctionRenderedIsland>');
  // The browser gets the props as JSON, so this does too. Otherwise the two could differ.
  const html = given.renderInBuild(JSON.parse(attributes['data-props'] ?? '{}') as Props);
  return <div {...attributes} {...{ [SEALED_ATTRIBUTE]: html }} dangerouslySetInnerHTML={{ __html: html }} />;
}
