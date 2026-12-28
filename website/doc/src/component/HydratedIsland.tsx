/* A sketch, and not a design: Hardkopy can't build this. It's here to find out how a site's
   code should read (/doc/ai/temp/shorn/build-and-browser/principles.md).

   A shortcut for an island that hydrates, so that its props are written once and always match.
   Nothing uses it yet. Hardkopy could supply it, and a site could write it just as well, because
   it only uses what a site can use:

     <HydratedIsland
       on="visible"
       component={PictureViewer}
       runInBrowser={hydratePictureViewer}
       props={{ startAt: 0 }}
     /> */
import type { ComponentType } from 'react';
import type { BrowserFunction } from 'hardkopy/browser/browser-function';
import { islandStarter, type IslandEvent } from 'hardkopy/browser/island-starter';
import { Island } from 'hardkopy/build-library/island';

export function HydratedIsland<Props extends object>(
  { on, component: Component, runInBrowser, props }: {
    on: IslandEvent;
    component: ComponentType<Props>;
    runInBrowser: BrowserFunction<Props>;
    props: Props;
  },
) {
  return (
    <Island startedBy={islandStarter} on={on} runInBrowser={runInBrowser} props={props}>
      <Component {...props} />
    </Island>
  );
}
