/* The page with an island. The button's text changes when the island's
   function has run, and has loaded everything it loads later. An import from
   another folder starts at the root, because a fixture has no `#src/` of its own. */
import { islandStarter, pageScriptStart } from '#hardkopy/browser/island-starter.ts';
import { Island } from '#hardkopy/build-library/island.tsx';
import { PageScript } from '#hardkopy/build-library/page-script.tsx';
import { routeTo } from '#hardkopy/build-library/route.ts';
import { src as help } from '/src/help/index.tsx';
import { loadMore } from './island/load-more.ts';

export const src = import.meta;

export default function Body() {
  return (
    <>
      <h1>prefixed widget</h1>
      <Island
        startedBy={islandStarter}
        on={pageScriptStart}
        runInBrowser={loadMore}
        props={{ helpPage: routeTo(help) }}
      >
        <button type="button">load</button>
      </Island>
      <PageScript src={islandStarter} />
    </>
  );
}
