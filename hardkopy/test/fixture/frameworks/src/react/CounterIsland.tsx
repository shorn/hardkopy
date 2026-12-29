import { islandStarter, pageScriptStart } from '#hardkopy/browser/island-starter.ts';
import { FunctionRenderedIsland } from '#hardkopy/build-library/function-rendered-island.tsx';
import { renderWithReact } from '#hardkopy/build-library/render-with-react.ts';
import Counter from './Counter';
import { hydrateReactCounter } from './hydrate-counter.ts';

/* The layout has the script that starts it. */
export const ReactCounterIsland = ({ start }: { start: number }) => (
  <FunctionRenderedIsland
    startedBy={islandStarter}
    on={pageScriptStart}
    props={{ start }}
    renderInBuild={renderWithReact(Counter)}
    runInBrowser={hydrateReactCounter}
  />
);
