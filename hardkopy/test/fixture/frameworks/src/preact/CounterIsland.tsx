/* The markup comes from Preact's own server renderer, through the island's `html`, because
   React cannot render a Preact tree. This file itself is ordinary page JSX. */
import { h } from 'preact';
import { render } from 'preact-render-to-string';
import { islandStarter, pageScriptStart } from '#hardkopy/browser/island-starter.ts';
import { Island } from '#hardkopy/build-library/island.tsx';
import Counter from './Counter';
import { hydratePreactCounter } from './hydrate-counter.ts';

/* The layout has the script that starts it. */
export const PreactCounterIsland = ({ start }: { start: number }) => (
  <Island
    startedBy={islandStarter}
    on={pageScriptStart}
    runInBrowser={hydratePreactCounter}
    props={{ start }}
    html={render(h(Counter, { start }))}
  />
);
