import { islandStarter, pageScriptStart } from '#hardkopy/browser/island-starter.ts';
import { FunctionRenderedIsland } from '#hardkopy/build-library/function-rendered-island.tsx';
import { PageScript } from '#hardkopy/build-library/page-script.tsx';
import { renderWithReact } from '#hardkopy/build-library/render-with-react.ts';
import Exact from './Exact';
import { hydrateExact } from './hydrate-exact.ts';

export const ExactIsland = () => (
  <>
    <FunctionRenderedIsland
      startedBy={islandStarter}
      on={pageScriptStart}
      renderInBuild={renderWithReact(Exact)}
      runInBrowser={hydrateExact}
    />
    <PageScript src={islandStarter} />
  </>
);
