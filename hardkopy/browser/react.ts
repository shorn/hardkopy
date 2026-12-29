/* For an island that's a React component. Each makes the function that browserFunction
   takes:

     export const hydrateCounter = browserFunction(import.meta, hydrateWithReact(Counter));

   Importing this is what makes a script have React in it. Hardkopy only has this for React,
   because it depends on React already. For another framework, a site writes the few lines
   itself. */
import { createElement, type ComponentType } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import type { FunctionRenderedElement, RunInBrowser } from '#hardkopy/browser/browser-function.ts';

/** React takes over the HTML that's in the island already. The page makes that HTML with a
    <FunctionRenderedIsland>, and `renderInBuild={renderWithReact(…)}` with the same
    component. */
export const hydrateWithReact =
  <Props extends object>(component: ComponentType<Props>): RunInBrowser<Props, FunctionRenderedElement> =>
  (island, props) => {
    hydrateRoot(island, createElement(component, props), {
      onRecoverableError: (error) => {
        const name = component.displayName ?? (component.name || 'the component');
        console.error(
          `[hardkopy] React found other HTML in an island than ${name} renders, and rendered it again. The page has to ` +
            `make that HTML with <FunctionRenderedIsland renderInBuild={renderWithReact(${name})} … />, and ${name} has ` +
            'to render the same in the build as in the browser:',
          error,
        );
      },
    });
  };

/** React throws away the HTML in the island, and renders the component there. The two
    don't have to match, so the HTML can be something simpler for whoever has no
    JavaScript. */
export const replaceWithReact =
  <Props extends object>(component: ComponentType<Props>): RunInBrowser<Props> =>
  (island, props) =>
    createRoot(island).render(createElement(component, props));
