import { islandStarter, pageScriptStart } from '#hardkopy/browser/island-starter.ts';
import { Island } from '#hardkopy/build-library/island.tsx';
import { PageScript } from '#hardkopy/build-library/page-script.tsx';
import Exact from './Exact';
import { hydrateExact } from './hydrate-exact.ts';

export const ExactIsland = () => (
  <>
    <Island startedBy={islandStarter} on={pageScriptStart} runInBrowser={hydrateExact}>
      <Exact />
    </Island>
    <PageScript src={islandStarter} />
  </>
);
