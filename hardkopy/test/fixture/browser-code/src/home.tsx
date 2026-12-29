import { islandStarter, pageScriptStart, visible } from '#hardkopy/browser/island-starter.ts';
import { Island } from '#hardkopy/build-library/island.tsx';
import { PageScript } from '#hardkopy/build-library/page-script.tsx';
import { fail, failLater, load } from './load.ts';
import { clicked, siteStarter } from './site-starter.ts';
import { hydrateCounter, replaceCounter } from './counter-browser.ts';
import { Counter } from './Counter.tsx';

export const src = import.meta;
export const metadata = { title: 'Home' };
export const body = () => (
  <>
    <h1>Home</h1>
    <Island startedBy={islandStarter} on={pageScriptStart} runInBrowser={fail} />
    <Island startedBy={islandStarter} on={pageScriptStart} runInBrowser={failLater} />
    <Island startedBy={islandStarter} on={pageScriptStart} runInBrowser={load} props={{ quoted: `<"'&>` }}>
      <p>without JavaScript</p>
    </Island>
    <Island startedBy={siteStarter} on={clicked} runInBrowser={hydrateCounter} props={{ start: 3 }}>
      <Counter start={3} />
    </Island>
    <div style={{ height: '300vh' }} />
    <Island startedBy={islandStarter} on={visible} runInBrowser={replaceCounter} props={{ start: 7 }}>
      <p>seven</p>
    </Island>
    <PageScript src={islandStarter} />
    <PageScript src={siteStarter} />
    <PageScript src={islandStarter} />
  </>
);
