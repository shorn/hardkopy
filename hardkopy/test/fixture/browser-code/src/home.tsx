import { islandStarter, pageScriptStart, visible } from '#hardkopy/browser/island-starter.ts';
import { FunctionRenderedIsland } from '#hardkopy/build-library/function-rendered-island.tsx';
import { Island } from '#hardkopy/build-library/island.tsx';
import { PageScript } from '#hardkopy/build-library/page-script.tsx';
import { renderWithReact } from '#hardkopy/build-library/render-with-react.ts';
import { routeTo } from '#hardkopy/build-library/route.ts';
import { fail, failLater, load } from './load.ts';
import { clicked, siteStarter } from './site-starter.ts';
import { hydrateCounter, replaceCounter } from './counter-browser.ts';
import { Counter } from './Counter.tsx';
import { src as other } from './other.tsx';

export const src = import.meta;
export const metadata = { title: 'Home' };
export const body = () => (
  <>
    <h1>Home</h1>
    <Island startedBy={islandStarter} on={pageScriptStart} runInBrowser={fail} />
    <Island startedBy={islandStarter} on={pageScriptStart} runInBrowser={failLater} />
    <Island startedBy={islandStarter} on={pageScriptStart} runInBrowser={load} props={{ quoted: `<"'&>`, otherPage: routeTo(other) }}>
      <p>without JavaScript</p>
    </Island>
    <FunctionRenderedIsland
      startedBy={siteStarter}
      on={clicked}
      props={{ start: 3, otherPage: routeTo(other) }}
      renderInBuild={renderWithReact(Counter)}
      runInBrowser={hydrateCounter}
    />
    <div style={{ height: '300vh' }} />
    <Island startedBy={islandStarter} on={visible} runInBrowser={replaceCounter} props={{ start: 7, otherPage: routeTo(other) }}>
      <p>seven</p>
    </Island>
    <PageScript src={islandStarter} />
    <PageScript src={siteStarter} />
    <PageScript src={islandStarter} />
  </>
);
