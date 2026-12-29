import { doNothing } from './island/browser.ts';
import CounterIsland from './island/CounterIsland.tsx';
import Prose from './prose.md';
import { islandStarter, pageScriptStart } from '#hardkopy/browser/island-starter.ts';
import { Island } from '#hardkopy/build-library/island.tsx';
import { PageScript } from '#hardkopy/build-library/page-script.tsx';
import type { Metadata } from './metadata.ts';

export const src = import.meta;

export const metadata: Metadata = { title: 'Home' };

export const body = () => (
  <>
    <h1>Home</h1>
    <ul>
      <li id="page"><a href="/two">a page</a></li>
      <li id="full"><a href="https://site.example/two">a page, in full</a></li>
      <li id="test-site"><a href="https://test.site.example/two">a page, on the test site</a></li>
      <li id="website"><a href="https://github.com/shorn"><b>another</b> website</a></li>
      <li id="target"><a href="https://github.com/shorn" target="_self">with a target</a></li>
      <li id="mail"><a href="mailto:kopi@site.example">mail</a></li>
      <li id="download"><a href="/note.txt" download="download">a file</a></li>
    </ul>
    <Prose />
    <img src="/dot.svg" alt="dot" />
    <table>
      <tbody>
        <tr>
          <td>cell</td>
        </tr>
      </tbody>
    </table>
    <svg viewBox="0 0 12 12">
      <defs>
        <linearGradient id="fade" gradientUnits="userSpaceOnUse" />
      </defs>
      <path strokeWidth="2" d="M0 0h12" />
    </svg>
    <template>
      <a href="{{url}}">a placeholder</a>
      <a href="https://github.com/shorn">for a script</a>
    </template>
    <div dangerouslySetInnerHTML={{ __html: '<a id="bookmarklet" href="javascript:void(0)" onclick="go()">go</a>' }} />
    <CounterIsland start={41} />
    <Island startedBy={islandStarter} on={pageScriptStart} runInBrowser={doNothing}>
      <a href="https://github.com/shorn">in a plain island</a>
    </Island>
    <PageScript src={islandStarter} />
  </>
);
