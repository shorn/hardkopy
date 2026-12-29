/* The mistakes that tsc finds in an island. Nothing runs this file. It's part of
   `npm run typecheck`, which fails if one of these stops being an error, or if anything
   else here starts to be one. */
import { browserFunction, type FunctionRenderedElement } from '#hardkopy/browser/browser-function.ts';
import { createIslandStarter, islandEvents } from '#hardkopy/browser/create-island-starter.ts';
import { islandStarter, pageScriptStart, visible } from '#hardkopy/browser/island-starter.ts';
import { hydrateWithReact, replaceWithReact } from '#hardkopy/browser/react.ts';
import { FunctionRenderedIsland } from '#hardkopy/build-library/function-rendered-island.tsx';
import { Island } from '#hardkopy/build-library/island.tsx';
import { PageScript } from '#hardkopy/build-library/page-script.tsx';
import { renderWithReact } from '#hardkopy/build-library/render-with-react.ts';

const Counter = ({ start }: { start: number }) => <b>{start}</b>;
const Plain = () => <b>plain</b>;
const Titled = ({ title }: { title: string }) => <b>{title}</b>;

const noProps = browserFunction(import.meta, (island) => island.append('x'));
const slow = browserFunction(import.meta, async () => {});
const withProps = browserFunction<{ start: number }>(import.meta, (island, { start }) => island.append(String(start)));
const optional = browserFunction<{ start?: number }>(import.meta, () => {});
const hydrated = browserFunction(import.meta, hydrateWithReact(Counter));
const replaced = browserFunction(import.meta, replaceWithReact(Counter));
const plain = browserFunction(import.meta, hydrateWithReact(Plain));
const inOwnFunction = browserFunction(import.meta, (island: FunctionRenderedElement, props: { start: number }) => {
  void hydrateWithReact(Counter)(island, props);
  island.append('x');
});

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
    <Island startedBy={islandStarter} on={visible} runInBrowser={withProps} props={{ start: 1 }} />
    <Island startedBy={islandStarter} on={visible} runInBrowser={optional} />
    <Island startedBy={islandStarter} on={visible} runInBrowser={optional} props={{ start: 1 }} />
    <FunctionRenderedIsland
      startedBy={siteStarter}
      on={clicked}
      props={{ start: 1 }}
      renderInBuild={renderWithReact(Counter)}
      runInBrowser={hydrated}
    />
    <FunctionRenderedIsland
      startedBy={islandStarter}
      on={visible}
      props={{ start: 1 }}
      renderInBuild={renderWithReact(Counter)}
      runInBrowser={inOwnFunction}
    />
    <FunctionRenderedIsland
      startedBy={islandStarter}
      on={visible}
      props={{ start: 1 }}
      renderInBuild={({ start }) => `<svg width="${start}"></svg>`}
      runInBrowser={withProps}
    />
    <Island startedBy={siteStarter} on={visible} runInBrowser={replaced} props={{ start: 1 }} />
    <FunctionRenderedIsland startedBy={islandStarter} on={visible} renderInBuild={renderWithReact(Plain)} runInBrowser={plain} />
    {/* The text itself, which is as safe, and which no editor can click on. */}
    <Island startedBy={islandStarter} on="visible" runInBrowser={noProps} />
    <PageScript src={islandStarter} />
    <PageScript src={siteStarter} />
  </>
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
    <Island startedBy={islandStarter} on={visible} runInBrowser={replaced} props={{ start: '1' }} />
    {/* @ts-expect-error props for a function that takes none */}
    <Island startedBy={islandStarter} on={visible} runInBrowser={noProps} props={{ start: 1 }} />
    {/* @ts-expect-error an ordinary function */}
    <Island startedBy={islandStarter} on={visible} runInBrowser={(island: HTMLElement) => island.remove()} />
    {/* @ts-expect-error a component */}
    <Island startedBy={islandStarter} on={visible} runInBrowser={Plain} />
    {/* @ts-expect-error a function that hydrates, and HTML that it can't take over */}
    <Island startedBy={islandStarter} on={visible} runInBrowser={plain}><Plain /></Island>
    {/* @ts-expect-error the same, in a function of the site's own */}
    <Island startedBy={islandStarter} on={visible} runInBrowser={inOwnFunction} props={{ start: 1 }} />
    {/* @ts-expect-error nothing that makes the HTML */}
    <FunctionRenderedIsland startedBy={islandStarter} on={visible} runInBrowser={plain} />
    <FunctionRenderedIsland
      startedBy={islandStarter}
      on={visible}
      props={{ start: 1 }}
      // @ts-expect-error a component that takes other props than the browser's function
      renderInBuild={renderWithReact(Titled)}
      runInBrowser={hydrated}
    />
    {/* @ts-expect-error children */}
    <FunctionRenderedIsland startedBy={islandStarter} on={visible} renderInBuild={() => ''} runInBrowser={plain}>text</FunctionRenderedIsland>
    {/* @ts-expect-error a function in place of a starter */}
    <PageScript src={noProps} />
  </>
);

// @ts-expect-error a component without hydrateWithReact
export const wrongFunction = browserFunction(import.meta, Counter);

interface Sale {
  on: Date;
  total: number;
}
interface Sent {
  months: readonly string[];
  range: [from: number, to?: number];
  shown?: { kind: 'bar' | 'line' } | null;
  totals: Record<string, number>;
  inside: Sent[];
}

/** An interface is fine, as long as JSON can hold what's in it. */
export const sent = browserFunction<Sent>(import.meta, (island, { inside, range }) => island.append(inside[0]?.shown?.kind ?? range[0].toFixed()));

// @ts-expect-error a Date, which arrives as text
export const wrongProps = browserFunction<Sale>(import.meta, () => {});
// @ts-expect-error a Date further in
export const wrongInside = browserFunction<{ sales: Sale[] }>(import.meta, () => {});
// @ts-expect-error a Set, which arrives as an empty object
export const wrongSet = browserFunction(import.meta, (island: HTMLElement, props: { tags: Set<string> }) => island.append(...props.tags));
// @ts-expect-error a component that needs a Date
export const wrongComponent = browserFunction(import.meta, hydrateWithReact(({ on }: Sale) => <b>{on.getDate()}</b>));
// @ts-expect-error a component that needs a function
export const wrongCallback = browserFunction(import.meta, replaceWithReact(({ done }: { done: () => void }) => <b onClick={done}>x</b>));

export const alsoWrong = browserFunction<{ start: number }>(import.meta, (island, props) => {
  // @ts-expect-error a function of the site's own that hydrates, and doesn't say that it needs a FunctionRenderedIsland
  void hydrateWithReact(Counter)(island, props);
});
