/* How a site says that a function runs in a reader's browser.

     export const setUpMenu = browserFunction(import.meta, (island) => { … });

   A page gives it to an <Island> (build-library/island.tsx). The function gets the
   island's element, and nothing about it is specific to a framework.

   The build loads the file too, to find out which functions it has. So what's outside the
   function can't use anything that only a browser has. */
import type { ComponentType } from 'react';

/** What an island's function gets if the function needs no props. */
export type NoProps = Record<never, never>;

export interface RunInBrowser<Props> {
  (island: HTMLElement, props: Props): void | Promise<void>;
  /** The React component that takes over the HTML in the island, if one does. The build
      then renders what's inside the <Island> as React needs it, and refuses a page where
      that isn't what this component renders. hydrateWithReact sets it. */
  hydrates?: ComponentType<Props>;
}

/** A function that a reader's browser downloads and calls. */
export interface BrowserFunction<Props = NoProps> {
  readonly kind: 'browserFunction';
  /** The file that the function is in, from import.meta. */
  readonly url: string;
  readonly run: RunInBrowser<Props>;
}

/** Makes a function one that the browser runs. The file that has it is a script of its
    own, and has to export what this returns.

    The props are what the page gives to the <Island>. They reach the browser as JSON:

      browserFunction<{ start: number }>(import.meta, (island, { start }) => { … }) */
export const browserFunction = <Props extends object = NoProps>(
  file: ImportMeta,
  run: RunInBrowser<Props>,
): BrowserFunction<Props> => ({ kind: 'browserFunction', url: file.url, run });
