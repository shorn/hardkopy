/* A sketch, and not a design: Hardkopy can't build this. It's here to find out how a site's
   code should read (/doc/ai/temp/shorn/build-and-browser/principles.md).

   A shortcut for an island whose HTML and browser code are the same React component, so that it's
   named once and the two always match. Nothing uses it yet. Hardkopy could supply it, and a site
   could write it just as well, because it only uses what a site can use:

     <HydratedIsland on="scrolledIntoView" component={PictureViewer} props={{ startAt: 0 }} /> */
import type { ComponentType } from 'react';
import { islandStarter, type IslandEvent } from 'hardkopy/browser/island-starter';
import { reactHydrates } from 'hardkopy/browser/react';
import { Island } from 'hardkopy/build-library/island';

export function HydratedIsland<Props extends object>({ on, component: Component, props }: {
  on: IslandEvent;
  component: ComponentType<Props>;
  props: Props;
}) {
  return (
    <Island startedBy={islandStarter} on={on} runInBrowser={reactHydrates(Component)} props={props}>
      <Component {...props} />
    </Island>
  );
}
