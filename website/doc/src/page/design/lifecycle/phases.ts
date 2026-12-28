/* The phases of a build, for LifecycleDiagram.tsx. A sketch: lifecycle.md has the real text. */
export interface Phase {
  name: string;
  does: string;
  stopsWhen: string;
}

export const phases: readonly Phase[] = [
  {
    name: 'stage',
    does: 'Copies the asset store into out/asset-root/.',
    stopsWhen: "the asset store isn't there",
  },
  {
    name: 'generate',
    does: 'Writes a type file for each .md, .css and image file.',
    stopsWhen: "a type file can't be written",
  },
  {
    name: 'check',
    does: "Runs the site's own tsc.",
    stopsWhen: 'tsc finds a mistake',
  },
  {
    name: 'compile',
    does: 'Has Vite compile the scripts and styles.',
    stopsWhen: "Vite can't compile one of them",
  },
  {
    name: 'resolve',
    does: 'Lists everything that the site publishes, with its address.',
    stopsWhen: 'two things have the same address',
  },
  {
    name: 'prerender',
    does: 'Renders every page to HTML.',
    stopsWhen: "a link names something that isn't a page",
  },
  {
    name: 'compose',
    does: 'Checks the finished pages, and writes them to out/site/.',
    stopsWhen: 'an address on a page leads nowhere',
  },
];
