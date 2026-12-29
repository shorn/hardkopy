import { islandStarter, pageScriptStart } from '#hardkopy/browser/island-starter.ts';
import { FunctionRenderedIsland } from '#hardkopy/build-library/function-rendered-island.tsx';
import { PageScript } from '#hardkopy/build-library/page-script.tsx';
import { renderWithReact } from '#hardkopy/build-library/render-with-react.ts';
import Counter from './Counter';
import { hydrateCounter } from './hydrate-counter.ts';

export const CounterIsland = ({ start }: { start: number }) => (
  <>
    <FunctionRenderedIsland
      startedBy={islandStarter}
      on={pageScriptStart}
      props={{ start }}
      renderInBuild={renderWithReact(Counter)}
      runInBrowser={hydrateCounter}
    />
    <PageScript src={islandStarter} />
  </>
);
