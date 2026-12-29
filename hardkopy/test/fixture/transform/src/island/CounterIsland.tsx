import { islandStarter, pageScriptStart } from '#hardkopy/browser/island-starter.ts';
import { Island } from '#hardkopy/build-library/island.tsx';
import { hydrateCounter } from './browser.ts';
import { Counter } from './Counter.tsx';

const CounterIsland = ({ start }: { start: number }) => (
  <Island startedBy={islandStarter} on={pageScriptStart} runInBrowser={hydrateCounter} props={{ start }}>
    <Counter start={start} />
  </Island>
);
export default CounterIsland;
