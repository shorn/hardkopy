/* The mistakes that tsc finds in an island. Nothing runs this file. It's part of
   `npm run typecheck`, which fails if one of these stops being an error, or if anything
   else here starts to be one. */
import type { ComponentType } from 'react';
import { browserFunction, type BrowserFunction } from '#hardkopy/browser/browser-function.ts';
import { createIslandStarter, islandEvents } from '#hardkopy/browser/create-island-starter.ts';
import { islandStarter, pageScriptStart, visible } from '#hardkopy/browser/island-starter.ts';
import { hydrateWithReact, replaceWithReact } from '#hardkopy/browser/react.ts';
import { Island } from '#hardkopy/build-library/island.tsx';
import { PageScript } from '#hardkopy/build-library/page-script.tsx';

const Counter = ({ start }: { start: number }) => <b>{start}</b>;
const Plain = () => <b>plain</b>;

const noProps = browserFunction(import.meta, (island) => island.append('x'));
const slow = browserFunction(import.meta, async () => {});
const withProps = browserFunction<{ start: number }>(import.meta, (island, { start }) => island.append(String(start)));
const optional = browserFunction<{ start?: number }>(import.meta, () => {});
const hydrated = browserFunction(import.meta, hydrateWithReact(Counter));
const replaced = browserFunction(import.meta, replaceWithReact(Counter));
const plain = browserFunction(import.meta, hydrateWithReact(Plain));

const clicked = 'clicked';
const siteStarter = createIslandStarter(import.meta, {
  ...islandEvents,
  [clicked]: (island, start) => island.addEventListener('click', start, { once: true }),
});

export const right = (
  <>
    <Island startedBy={islandStarter} on={pageScriptStart} runInBrowser={noProps} />
    <Island startedBy={islandStarter} on={visible} runInBrowser={slow}>
      text <b>and more</b>
    </Island>
    <Island startedBy={islandStarter} on={visible} runInBrowser={withProps} props={{ start: 1 }} html="<b>1</b>" />
    <Island startedBy={islandStarter} on={visible} runInBrowser={optional} />
    <Island startedBy={islandStarter} on={visible} runInBrowser={optional} props={{ start: 1 }} />
    <Island startedBy={siteStarter} on={clicked} runInBrowser={hydrated} props={{ start: 1 }}>
      <Counter start={1} />
    </Island>
    <Island startedBy={siteStarter} on={visible} runInBrowser={replaced} props={{ start: 1 }} />
    <Island startedBy={islandStarter} on={visible} runInBrowser={plain}>
      <Plain />
    </Island>
    {/* The text itself, which is as safe, and which no editor can click on. */}
    <Island startedBy={islandStarter} on="visible" runInBrowser={noProps} />
    <PageScript src={islandStarter} />
    <PageScript src={siteStarter} />
  </>
);

/** A shortcut that a site can write, which gives the props to both. */
export const Hydrated = <Props extends object>({ component: Component, runInBrowser, props }: {
  component: ComponentType<Props>;
  runInBrowser: BrowserFunction<Props>;
  props: Props;
}) => (
  <Island startedBy={islandStarter} on={visible} runInBrowser={runInBrowser} props={props}>
    <Component {...props} />
  </Island>
);

export const wrong = (
  <>
    {/* @ts-expect-error a misspelt event */}
    <Island startedBy={islandStarter} on="visable" runInBrowser={noProps} />
    {/* @ts-expect-error an event that only the other starter has */}
    <Island startedBy={islandStarter} on={clicked} runInBrowser={noProps} />
    {/* @ts-expect-error props that are left out */}
    <Island startedBy={islandStarter} on={visible} runInBrowser={withProps} />
    {/* @ts-expect-error a misspelt prop */}
    <Island startedBy={islandStarter} on={visible} runInBrowser={withProps} props={{ begin: 1 }} />
    {/* @ts-expect-error a prop of the wrong type */}
    <Island startedBy={islandStarter} on={visible} runInBrowser={hydrated} props={{ start: '1' }} />
    {/* @ts-expect-error props for a function that takes none */}
    <Island startedBy={islandStarter} on={visible} runInBrowser={noProps} props={{ start: 1 }} />
    {/* @ts-expect-error an ordinary function */}
    <Island startedBy={islandStarter} on={visible} runInBrowser={(island: HTMLElement) => island.remove()} />
    {/* @ts-expect-error a component */}
    <Island startedBy={islandStarter} on={visible} runInBrowser={Plain} />
    {/* @ts-expect-error both children and html */}
    <Island startedBy={islandStarter} on={visible} runInBrowser={noProps} html="<b></b>">text</Island>
    {/* @ts-expect-error a function in place of a starter */}
    <PageScript src={noProps} />
  </>
);

// @ts-expect-error a component without hydrateWithReact
export const wrongFunction = browserFunction(import.meta, Counter);
