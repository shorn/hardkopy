/* The markup comes from Preact's own server renderer, because React cannot render a
   Preact tree. This file itself is ordinary page JSX. */
import { h } from 'preact';
import { render } from 'preact-render-to-string';
import { islandStarter, pageScriptStart } from '#hardkopy/browser/island-starter.ts';
import { FunctionRenderedIsland } from '#hardkopy/build-library/function-rendered-island.tsx';
import Counter from './Counter';
import { hydratePreactCounter } from './hydrate-counter.ts';

/* The layout has the script that starts it. */
export const PreactCounterIsland = ({ start }: { start: number }) => (
  <FunctionRenderedIsland
    startedBy={islandStarter}
    on={pageScriptStart}
    props={{ start }}
    renderInBuild={(props) => render(h(Counter, props))}
    runInBrowser={hydratePreactCounter}
  />
);
