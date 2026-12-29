/* For a <FunctionRenderedIsland> that's a React component. It's the build's half of
   hydrateWithReact (browser/react.ts). */
import { createElement, type ComponentType } from 'react';
import { renderToString } from 'react-dom/server';

/** Makes a component's HTML in the form that React can take over in the browser. */
export const renderWithReact =
  <Props extends object>(component: ComponentType<Props>) =>
  (props: Props): string =>
    renderToString(createElement(component, props));
