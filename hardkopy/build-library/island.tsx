/* A part of a page that a reader's browser does something with:

     <Island startedBy={islandStarter} on="pageScriptStart" runInBrowser={setUpMenu}>
       <ul>…</ul>
     </Island>
     <PageScript src={islandStarter} />

   What's inside the tags is on the page for everybody, also without JavaScript. The
   element around it says which function the browser has to call, and when, and
   internal/start-islands.ts reads that.

   HTML that a framework takes over in the browser has to stay exactly as the framework
   rendered it, so it's sealed (internal/page-tree.ts). Anything else inside an island is
   treated like the rest of the page.

   Props are not hand-escaped, deliberately: React escapes attribute values
   already, and U+2028/U+2029 are inert inside an attribute. A
   `<script type="application/json">` carrier would need manual escaping of
   `<`, `>`, `&` and the line separators — the reason this uses an attribute. */
import { createElement, type ComponentType, type ReactNode } from 'react';
import { renderToString } from 'react-dom/server';
import type { BrowserFunction, NoProps } from '#hardkopy/browser/browser-function.ts';
import type { IslandStarter } from '#hardkopy/browser/create-island-starter.ts';
import { SEALED_ATTRIBUTE } from '#hardkopy/internal/page-tree.ts';
import { besidePage, browserFileOf, noteIsland } from '#hardkopy/internal/render-slot.ts';

export type IslandProps<Event extends string, Props> = {
  /** The script that starts the island. The page has to have it, in a <PageScript>. */
  startedBy: IslandStarter<Event>;
  /** When the function runs. The starter says which events there are. */
  on: NoInfer<Event>;
  /** What the browser does with the island. */
  runInBrowser: BrowserFunction<Props>;
} & PropsFor<Props> &
  (
    | { children?: ReactNode; html?: never }
    /** HTML that another framework rendered, for its own code to take over. */
    | { html: string; children?: never }
  );

/** What the function gets as its second argument. It goes to the browser as JSON. */
type PropsFor<Props> = keyof Props extends never
  ? { props?: never }
  : NoProps extends Props
    ? { props?: NoInfer<Props> }
    : { props: NoInfer<Props> };

export function Island<Event extends string, Props>(given: IslandProps<Event, Props>) {
  const { startedBy, on, runInBrowser, props, children, html } = given;
  const { name, address, stylesheets } = browserFileOf(runInBrowser, '<Island>');
  const starter = browserFileOf(startedBy, '<Island>').address;
  const { hydrates } = runInBrowser.run;
  const sealed = html ?? (hydrates === undefined ? undefined : renderToString(children));

  noteIsland({
    name,
    starter,
    given,
    problem:
      whyNoEvent(startedBy, on) ??
      (hydrates === undefined || html !== undefined ? undefined : whyNotHydrated(sealed ?? '', hydrates as ComponentType, props)),
  });
  const attributes = {
    className: 'island',
    'data-island': name,
    'data-on': on,
    'data-starter': starter,
    'data-script': address,
    'data-stylesheets': stylesheets.length === 0 ? undefined : stylesheets.join(' '),
    'data-props': props === undefined ? undefined : JSON.stringify(props),
  };
  if (sealed === undefined) return <div {...attributes}>{children}</div>;
  return <div {...attributes} {...{ [SEALED_ATTRIBUTE]: sealed }} dangerouslySetInnerHTML={{ __html: sealed }} />;
}

/** In a build tsc finds this first, but dev doesn't run tsc. */
function whyNoEvent({ events }: IslandStarter<string>, on: string): string | undefined {
  if (Object.hasOwn(events, on)) return undefined;
  return `its starter has no event called ${on}. It has ${Object.keys(events).join(', ')}`;
}

/** React expects to find in the browser what the component renders there, and the props get
    there as JSON. So that's what the HTML is compared with. */
function whyNotHydrated(html: string, component: ComponentType, props: unknown): string | undefined {
  const inBrowser = JSON.stringify(props ?? {});
  const expected = besidePage(() => renderToString(createElement(component, JSON.parse(inBrowser) as object)));
  if (expected === html) return undefined;
  const at = [...html].findIndex((character, i) => character !== expected[i]);
  const from = Math.max(0, (at === -1 ? html.length : at) - 20);
  const excerpt = (text: string): string => JSON.stringify(text.slice(from, from + 60));
  return (
    `React can't take over the HTML inside it, because ${component.displayName ?? (component.name || 'its component')} ` +
    `renders something else with the props ${inBrowser}. Inside the island is ${excerpt(html)}, and the component ` +
    `renders ${excerpt(expected)}. Put the component inside the island with the same props, and nothing else`
  );
}
