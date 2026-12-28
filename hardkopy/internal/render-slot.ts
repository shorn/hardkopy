/* How the site reaches code that runs while a page is made: the md vocabulary's link
   wrapper, islands, and the site's own transforms and checks. It's node's
   AsyncLocalStorage, because a transform can wait for something, and dev can make
   another page in the meantime. Why not React context or a threaded parameter:
   decisions.md. */
import { AsyncLocalStorage } from 'node:async_hooks';
import type { Element } from 'hast';
import type { BrowserFile, BrowserFiles, BrowserValue } from '#hardkopy/internal/browser-export.ts';
import { Written, writtenOutsidePages } from '#hardkopy/internal/written.ts';
import type { MadeIsland, MarkdownLink, Problem, Site, SiteNotFoundPage, SitePage } from '#hardkopy/internal/model.ts';

/** What a page has while it's made. */
export interface Render {
  site: Site;
  page: SitePage | SiteNotFoundPage;
  /** The scripts that the page's islands and starters can use. */
  browserFiles: BrowserFiles;
  /** Filled as the page is made. */
  islands: MadeIsland[];
  /** Filled as the page is made, and so are the problems. */
  markdownLinks: MarkdownLink[];
  /** Filled as TSX and markdown make the page. */
  written: Written;
  /** What a problem that one of the site's own checks found is about, if it's one element. */
  elementOf: Map<string, Element>;
  /** What's found to be wrong with the page while it's made: a markdown link to a file
      that isn't one page, a plugin's warning, and whatever the site's own checks say. */
  problems: Problem[];
  /** Which of the site's lists the function that's running now is in. */
  list: 'transforms' | 'checks';
  /** How many pieces of the page transforms have rendered. */
  pieceCount: number;
}

/** One for the whole process, because there can be two copies of this module: Vite loads
    one for the site, and node loads another for a package from npm that imports Hardkopy,
    such as one with transforms in it. */
const slot = ((globalThis as { [key: symbol]: unknown })[Symbol.for('hardkopy.render')] ??=
  new AsyncLocalStorage<Render>()) as AsyncLocalStorage<Render>;

/** Makes one page, with the site reachable from anything that's called for it. */
export const withRender = <T>(render: Render, run: () => T): T => slot.run(render, run);

/** For what TSX makes now, which can be for no page. */
export const writtenNow = (): Written => slot.getStore()?.written ?? writtenOutsidePages;

export function currentRender(what: string): Render {
  const render = slot.getStore();
  if (render === undefined) {
    throw new Error(`${what} only works while a page is rendered`);
  }
  return render;
}

/** The script that has a browser function or a starter in it. */
export function browserFileOf(value: BrowserValue, usedBy: string): BrowserFile {
  const file = currentRender(usedBy).browserFiles.get(value);
  if (file === undefined) {
    throw new Error(
      `${usedBy} was given something from ${value?.url} that the file doesn't export — export it, because the ` +
        'browser finds it by the name that its file exports it by',
    );
  }
  if ('problem' in file) throw new Error(`${usedBy}: ${file.problem}`);
  return file;
}

export const noteIsland = (island: MadeIsland): void => {
  currentRender('<Island>').islands.push(island);
};

/** Runs something that renders, without noting any of it as part of the page. */
export const besidePage = <T>(run: () => T): T =>
  slot.run({ ...currentRender('this'), written: new Written(), markdownLinks: [], problems: [], islands: [] }, run);
