/* What the author of a site wrote, noted while a page is made: each element and component
   in its TSX, and each link in its markdown, with the file and line. React and the parser
   lose that, so whatever is found to be wrong afterwards is looked up here
   (internal/check/source-place.ts).

   Nothing here is on the page, or decides whether anything is a mistake. */

/** A line of a file. The file is an absolute path, as Vite gives it. */
export interface WrittenAt {
  file: string;
  line: number;
}

/** An element or a component, as TSX made it. */
export interface Made extends WrittenAt {
  /** 'a' for an <a>. Undefined for a component. */
  tag: string | undefined;
  /** 'Island' for an <Island>. Undefined for an element, and for a component without a name. */
  component: string | undefined;
  props: Readonly<Record<string, unknown>>;
}

/** A link in markdown, or in an md template. */
export interface MadeLink extends WrittenAt {
  /** The address that's on the page: for a link to a file, that of its page. */
  href: string;
}

export class Written {
  readonly made: Made[] = [];
  readonly links: MadeLink[] = [];
}

/** TSX that runs when its module loads, and so isn't for one page. There's one for the whole
    process, for the same reason as in internal/page/render-slot.ts. */
export const writtenOutsidePages = ((globalThis as { [key: symbol]: unknown })[Symbol.for('hardkopy.written')] ??=
  new Written()) as Written;

/** Leaves out what a file had before it was edited, in dev. */
export function forgetFile(file: string): void {
  const { made } = writtenOutsidePages;
  made.splice(0, made.length, ...made.filter((it) => it.file !== file));
}
