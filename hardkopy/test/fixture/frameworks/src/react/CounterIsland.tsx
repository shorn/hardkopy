import { islandStarter, pageScriptStart } from '#hardkopy/browser/island-starter.ts';
import { Island } from '#hardkopy/build-library/island.tsx';
import Counter from './Counter';
import { hydrateReactCounter } from './hydrate-counter.ts';

/* The layout has the script that starts it. */
export const ReactCounterIsland = ({ start }: { start: number }) => (
  <Island startedBy={islandStarter} on={pageScriptStart} runInBrowser={hydrateReactCounter} props={{ start }}>
    <Counter start={start} />
  </Island>
);
