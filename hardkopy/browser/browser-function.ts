/* How a site says that a function runs in a reader's browser.

     export const setUpMenu = browserFunction(import.meta, (island) => { … });

   A page gives it to an <Island> (build-library/island.tsx) or a <FunctionRenderedIsland>
   (build-library/function-rendered-island.tsx). The function gets the island's element, and nothing about it is specific to a framework.

   The build loads the file too, to find out which functions it has. So what's outside the
   function can't use anything that only a browser has. */

/** What an island's function gets if the function needs no props. */
export type NoProps = Record<never, never>;

/** The props that a browser function can ask for: the ones that JSON can hold. The build
    writes an island's props into the page as JSON, and the browser reads them from there. So
    a function can't ask for a Date, a Map or another function, for example.

    To send a Date, turn it into text on the page, and back in your function. The JavaScript
    page of Hardkopy's docs shows how. A React component for an island can't ask for a
    function either, even if it's optional: wrap it in a component that doesn't. */
export type JsonProps<Props> = { [Key in keyof Props]: AsJson<Props[Key]> };

/** The same type again, if JSON can hold all of it. */
type AsJson<Value> = Value extends string | number | boolean | null | undefined
  ? Value
  : Value extends NotInJson
    ? JsonCannotHoldThis
    : { [Key in keyof Value]: AsJson<Value[Key]> };

type NotInJson = Date | RegExp | bigint | symbol | ReadonlyMap<unknown, unknown> | ReadonlySet<unknown> | ((...given: never) => unknown);

/** What tsc's message says in the place of a Date and the like. Nothing has this type. */
interface JsonCannotHoldThis {
  readonly sendItAsText: never;
}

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

    The props are what the page gives to the island. They're sent to the browser as JSON, so
    they can only have in them what JSON can hold (JsonProps):

      browserFunction<{ start: number }>(import.meta, (island, { start }) => { … }) */
export const browserFunction = <Props extends JsonProps<Props> = NoProps, IslandElement extends HTMLElement = HTMLElement>(
  file: ImportMeta,
  run: RunInBrowser<Props, IslandElement>,
): BrowserFunction<Props, IslandElement> => ({ kind: 'browserFunction', url: file.url, run });
