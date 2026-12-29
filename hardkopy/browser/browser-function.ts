/* How a site says that a function runs in a reader's browser.

     export const setUpMenu = browserFunction(import.meta, (island) => { … });

   A page gives it to an <Island> (build-library/island.tsx) or a <FunctionRenderedIsland>
   (build-library/function-rendered-island.tsx). The function gets the island's element, and nothing about it is specific to a framework.

   The build loads the file too, to find out which functions it has. So what's outside the
   function can't use anything that only a browser has. */

/** What an island's function gets if the function needs no props. */
export type NoProps = Record<never, never>;

/** The element of a <FunctionRenderedIsland>. A function that needs this element only works
    with HTML that `renderInBuild` made, so tsc refuses it in an <Island>. A function of your
    own that calls such a function has to ask for this element too:

      browserFunction(import.meta, (island: FunctionRenderedElement, props: { start: number }) => { … }) */
export interface FunctionRenderedElement extends HTMLElement {
  /** Only for tsc, to tell this element from any other. Nothing sets it. */
  readonly htmlFrom: 'renderInBuild';
}

/** Gets the island's element, and the props that the page gives to the island. */
export type RunInBrowser<Props, IslandElement extends HTMLElement = HTMLElement> = (
  island: IslandElement,
  props: Props,
) => void | Promise<void>;

/** A function that a reader's browser downloads and calls. */
export interface BrowserFunction<Props = NoProps, IslandElement extends HTMLElement = HTMLElement> {
  readonly kind: 'browserFunction';
  /** The file that the function is in, from import.meta. */
  readonly url: string;
  readonly run: RunInBrowser<Props, IslandElement>;
}

/** Makes a function one that the browser runs. The file that has it is a script of its
    own, and has to export what this returns.

    The props are what the page gives to the island. They reach the browser as JSON:

      browserFunction<{ start: number }>(import.meta, (island, { start }) => { … }) */
export const browserFunction = <Props extends object = NoProps, IslandElement extends HTMLElement = HTMLElement>(
  file: ImportMeta,
  run: RunInBrowser<Props, IslandElement>,
): BrowserFunction<Props, IslandElement> => ({ kind: 'browserFunction', url: file.url, run });
