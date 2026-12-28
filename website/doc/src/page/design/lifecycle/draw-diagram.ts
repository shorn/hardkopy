/* A sketch, and not a design: Hardkopy can't build this. It's here to find out how a site's
   code should read (/doc/ai/temp/shorn/build-and-browser/principles.md).

   Draws the diagram in the reader's browser. LifecycleDiagram.tsx has the list that it
   replaces. */
import { runsInBrowser } from 'hardkopy/browser/runs-in-browser';
import type { Phase } from './phases.ts';

export const drawDiagram = runsInBrowser<{ phases: readonly Phase[] }>(
  async (island, { phases }) => {
    // Mermaid is big, so it's only downloaded here, when a reader has scrolled to the diagram.
    const { default: mermaid } = await import('mermaid');
    const { svg } = await mermaid.render('lifecycle-diagram', diagramOf(phases));

    const diagram = document.createElement('div');
    diagram.innerHTML = svg;
    const detail = document.createElement('p');
    detail.textContent = 'Click a phase to see what it does.';

    for (const box of diagram.querySelectorAll('.node')) {
      const phase = phases.find(({ name }) => name === box.textContent.trim());
      if (!phase) continue;
      box.addEventListener('click', () => {
        detail.textContent = `${phase.does} The build stops here when ${phase.stopsWhen}.`;
      });
    }

    // Until now the reader has the list, and keeps it if anything above fails.
    island.replaceChildren(diagram, detail);
  },
);

/** The diagram in Mermaid's own language: 'flowchart LR', and then 'stage --> generate --> …'. */
const diagramOf = (phases: readonly Phase[]): string =>
  `flowchart LR\n${phases.map(({ name }) => name).join(' --> ')}`;
