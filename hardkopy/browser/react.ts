/* For an island that's a React component. Each makes the function that browserFunction
   takes:

     export const hydrateCounter = browserFunction(import.meta, hydrateWithReact(Counter));

   Importing this is what makes a script have React in it. Hardkopy only has this for React,
   because it depends on React already. For another framework, a site writes the few lines
   itself. */
import { createElement, type ComponentType } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import type { RunInBrowser } from '#hardkopy/browser/browser-function.ts';

/** React takes over the HTML that's in the island already. That has to be what the
    component renders with the island's props, and the build checks it. */
export function hydrateWithReact<Props extends object>(component: ComponentType<Props>): RunInBrowser<Props> {
  const run = (island: HTMLElement, props: Props): void => {
    hydrateRoot(island, createElement(component, props), {
      onRecoverableError: (error) => {
        console.error("[hardkopy] React found other HTML in an island than it expected, and rendered it again:", error);
      },
    });
  };
  return Object.assign(run, { hydrates: component });
}

/** React throws away the HTML in the island, and renders the component there. The two
    don't have to match, so the HTML can be something simpler for whoever has no
    JavaScript. */
export const replaceWithReact =
  <Props extends object>(component: ComponentType<Props>): RunInBrowser<Props> =>
  (island, props) =>
    createRoot(island).render(createElement(component, props));
