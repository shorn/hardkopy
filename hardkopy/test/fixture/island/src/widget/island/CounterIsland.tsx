import { islandStarter, pageScriptStart } from '#hardkopy/browser/island-starter.ts';
import { Island } from '#hardkopy/build-library/island.tsx';
import { PageScript } from '#hardkopy/build-library/page-script.tsx';
import Counter from './Counter';
import { hydrateCounter } from './hydrate-counter.ts';

export const CounterIsland = ({ start }: { start: number }) => (
  <>
    <Island startedBy={islandStarter} on={pageScriptStart} runInBrowser={hydrateCounter} props={{ start }}>
      <Counter start={start} />
    </Island>
    <PageScript src={islandStarter} />
  </>
);
