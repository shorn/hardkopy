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
      onUncaughtError: sayWhichIsland(island),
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
    createRoot(island, { onUncaughtError: sayWhichIsland(island) }).render(createElement(component, props));

/** React removes everything in the island if a component throws an error that no error
    boundary catches. That can be long after the island started, so the starter can't
    report it. */
const sayWhichIsland =
  (element: HTMLElement) =>
  (error: unknown, { componentStack }: { componentStack?: string | undefined }): void => {
    const name = element.closest<HTMLElement>('[data-island]')?.dataset['island'] ?? '';
    console.error(
      `[hardkopy] The island ${name} is gone from the page, because a component in it threw an error, and no error ` +
        `boundary caught that. The error comes after this message. The component is the first one here:${componentStack ?? ''}`,
    );
    // What React does without this function, so whatever a site has that collects errors still gets it.
    reportError(error);
  };
