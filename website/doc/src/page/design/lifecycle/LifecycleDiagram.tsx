/* A sketch, and not a design: Hardkopy can't build this. It's here to find out how a site's
   code should read (/doc/ai/temp/shorn/build-and-browser/principles.md).

   The phases of a build. Everybody gets a list. In a browser that runs JavaScript, a diagram
   takes its place once the reader scrolls to it, and clicking a phase says more about it. */
import { islandStarter } from 'hardkopy/browser/island-starter';
import { Island } from 'hardkopy/build-library/island';
import { drawDiagram } from './draw-diagram.ts';
import { phases } from './phases.ts';

export const LifecycleDiagram = () => (
  <Island startedBy={islandStarter} on="scrolledIntoView" run={drawDiagram} props={{ phases }}>
    <ol>
      {phases.map(({ name, does }) => (
        <li key={name}>
          <strong>{name}</strong>: {does}
        </li>
      ))}
    </ol>
  </Island>
);
