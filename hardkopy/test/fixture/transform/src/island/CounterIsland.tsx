import { islandStarter, pageScriptStart } from '#hardkopy/browser/island-starter.ts';
import { FunctionRenderedIsland } from '#hardkopy/build-library/function-rendered-island.tsx';
import { renderWithReact } from '#hardkopy/build-library/render-with-react.ts';
import { hydrateCounter } from './browser.ts';
import { Counter } from './Counter.tsx';

const CounterIsland = ({ start }: { start: number }) => (
  <FunctionRenderedIsland
    startedBy={islandStarter}
    on={pageScriptStart}
    props={{ start }}
    renderInBuild={renderWithReact(Counter)}
    runInBrowser={hydrateCounter}
  />
);
export default CounterIsland;
