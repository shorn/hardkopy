/* The ids of the headings that markdown makes, so that a link can go to one.

   The id is made from the heading's words by GitHub's rule, which VS Code uses
   too. So the `#fragment` that either of them shows for a heading in a .md file
   is right on the site as well.

   An id has to be unique on its page, and a page can be made of several .md
   files. So the ids in use are kept for one render of one page, in a module
   slot, which is safe for the reason given in internal/routes.ts. */
import type { ElementContent } from 'hast';

let taken: Set<string> | null = null;

/** Run the render of one page, in which no two headings get the same id. */
export function withHeadingIds<T>(render: () => T): T {
  taken = new Set();
  try {
    return render();
  } finally {
    taken = null;
  }
}

/** The id of a heading with these words, or undefined when they have nothing in
    them to make one from. The second heading with the same words gets `-1` at
    the end, and the third `-2`. */
export function headingId(text: string): string | undefined {
  const fromText = text
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\p{Pc}\- ]/gu, '')
    .replaceAll(' ', '-');
  if (fromText === '') return undefined;
  let id = fromText;
  for (let n = 1; taken?.has(id); n++) id = `${fromText}-${n}`;
  taken?.add(id);
  return id;
}

/** A node's words, without its markup. `valueOf` gives the text of a `${}`
    value, by the name that internal/md-ast.ts gave its place. */
export function textOf(node: ElementContent, valueOf: (name: string) => string): string {
  if (node.type === 'text') return node.value;
  if (node.type !== 'element') return '';
  if (node.tagName === 'md-hole') return valueOf(String(node.properties['name']));
  return node.children.map((child) => textOf(child, valueOf)).join('');
}
