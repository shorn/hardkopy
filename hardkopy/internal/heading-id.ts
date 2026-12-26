/* The ids of the headings that markdown makes, so that a link can go to one.

   The id is made from the heading's words by GitHub's rule, which VS Code uses
   too. So the `#fragment` that either of them shows for a heading in a .md file
   is right on the site as well. Only for a heading with a picture in it do they
   differ, because VS Code counts the picture's alt text.

   An id has to be unique on its page. But a page can have several pieces of
   markdown on it, a .md file or an md`` template each, and elements that the
   site gave an id itself. If an id is on a page twice:
   - the site's own element keeps it, and so do the links to it
   - the headings get a number at the end, counted from the top of the page down,
     and a piece's links to its own headings follow them

   Which headings a page has is only known when it's finished. A site can render a
   piece and not show it, to make a table of contents or an excerpt from it. So
   no number is given out while a page renders: withHeadingIds looks at the
   finished page, and renders it again if it has to. What that doesn't reach gets
   its number in the HTML. So no page is refused for an id that a heading was given
   here.

   What it needs from a render is kept in a module slot, which is safe for the
   reason given in internal/routes.ts. */
import type { Element, ElementContent, Root, RootContent } from 'hast';
import { elementsOf, idsIn, unescapeAttr } from '#hardkopy/internal/html.ts';

/** One render of one page. */
interface PageRender {
  /** For each render of a piece of markdown, the text that it was made from. */
  pieces: string[];
  /** What a heading is called on the page, given the place of its piece in
      `pieces`, and what it's called by itself. */
  idOf: (index: number, ownId: string) => string;
  /** The ids that the site gave to something itself, as far as they are known. */
  siteIds: ReadonlySet<string>;
}

let current: PageRender | null = null;

/** Every id that a heading from markdown has had by itself so far. */
const ownIds = new Set<string>();

function renderWith(
  render: () => string,
  idOf: PageRender['idOf'],
  siteIds: ReadonlySet<string> = new Set(),
): { html: string; ids: string[]; pieces: readonly string[] } {
  const pieces: string[] = [];
  current = { pieces, idOf, siteIds };
  try {
    const html = render();
    return { html, ids: idsIn(elementsOf(html)), pieces };
  } finally {
    current = null;
  }
}

/** The start of an id that no site uses. */
const MARK = 'hardkopy-heading-';

/** Render one page, in which every heading from markdown gets an id that nothing
    else on the page has. `render` is called again for a page that has an id twice.
    So a component mustn't remember anything from one render to the next, as for
    dev, which renders a page for every request. */
export function withHeadingIds(render: () => string): string {
  const plain = renderWith(render, (_index, ownId) => ownId);
  if (!hasHeadingRepeat(plain.ids)) return plain.html;
  try {
    return numberInHtml(renderNumbered(render));
  } catch {
    // The page itself is fine, as it rendered once. But the site's own code can
    // look something up by the id of a heading, and only know the plain one.
    return numberInHtml(plain.html);
  }
}

/** Whether a heading from markdown has an id that is on the page twice. */
const hasHeadingRepeat = (ids: readonly string[]): boolean => {
  const own = ids.filter((id) => ownIds.has(id));
  return new Set(own).size < own.length;
};

function renderNumbered(render: () => string): string {
  // This render is only there to see which heading is where. Its ids say so. A
  // mark next to the id would do that for every page, but a site that renders a
  // piece itself, and looks for `<h2 id="…">` in it, would get the mark too.
  const marked = renderWith(render, (index, ownId) => `${MARK}${index}-${ownId}`);
  const siteIds = new Set(marked.ids.filter((id) => !id.startsWith(MARK)));
  const taken = new Set(siteIds);
  const idByMark = new Map<string, string>();
  const shown = new Set<number>();
  for (const id of marked.ids) {
    if (!id.startsWith(MARK) || idByMark.has(id)) continue;
    const dash = id.indexOf('-', MARK.length);
    const free = firstFree(id.slice(dash + 1), taken);
    taken.add(free);
    idByMark.set(id, free);
    shown.add(Number(id.slice(MARK.length, dash)));
  }

  const shownAs = matchToShown(marked.pieces, shown);
  // a heading that isn't on the page has nothing to share its id with
  const idOf = (index: number, ownId: string): string =>
    idByMark.get(`${MARK}${shownAs[index]}-${ownId}`) ?? ownId;
  return renderWith(render, idOf, siteIds).html;
}

/** A heading as React writes it for markdown, up to the end of its id. */
const HEADING_RE = /<h[1-6] id="([^"]*)/g;

/** Numbers the headings that a second render doesn't reach, because the site made
    their HTML before the page was rendered, or kept it from another time. The links
    in that HTML stay as they are, so they go to the first of the headings. */
function numberInHtml(html: string): string {
  const elements = elementsOf(html);
  if (!hasHeadingRepeat(idsIn(elements))) return html;
  const isOwn = (id: string): boolean => ownIds.has(unescapeAttr(id));
  const others = elements.replace(HEADING_RE, (heading, id: string) => (isOwn(id) ? '' : heading));
  const taken = new Set(idsIn(others));
  return html.replace(HEADING_RE, (heading, id: string) => {
    if (!isOwn(id)) return heading;
    const ownId = unescapeAttr(id);
    const free = firstFree(ownId, taken);
    taken.add(free);
    return heading + free.slice(ownId.length);
  });
}

function firstFree(id: string, taken: ReadonlySet<string>): string {
  let free = id;
  for (let n = 1; taken.has(free); n++) free = `${id}-${n}`;
  return free;
}

/** For the place of each render in `pieces`, the place of the one that the page
    shows. That's its own, unless the page doesn't show it. Then the site has
    rendered the piece to read something from it, and the one that's shown has the
    same text. If several have, the first one that's read is taken for the first
    one that's shown, and so on. */
function matchToShown(pieces: readonly string[], shown: ReadonlySet<number>): number[] {
  const shownAs = [...pieces.keys()];
  for (const same of Map.groupBy(pieces.keys(), (index) => pieces[index]!).values()) {
    const onPage = same.filter((index) => shown.has(index));
    const others = same.filter((index) => !shown.has(index));
    for (const [nth, index] of others.entries()) {
      shownAs[index] = onPage[nth % onPage.length] ?? index;
    }
  }
  return shownAs;
}

/** What a piece of markdown calls its headings on the page. */
interface PieceIds {
  headingId: (ownId: string) => string;
  /** The id that the piece's own link to a heading goes to. */
  linkedId: (ownId: string) => string;
}

/** To be called for each render of a piece of markdown. `text` is what the piece
    was made from, with the `${}` values. Outside of a page's render, such as at
    the top of a file, a heading has the id that it has by itself. */
export function startPiece(text: string): PieceIds {
  if (current === null) return { headingId: (ownId) => ownId, linkedId: (ownId) => ownId };
  const { pieces, idOf, siteIds } = current;
  const index = pieces.push(text) - 1;
  return {
    headingId: (ownId) => idOf(index, ownId),
    linkedId: (ownId) => (siteIds.has(ownId) ? ownId : idOf(index, ownId)),
  };
}

/** The ids that the headings of one piece of markdown have by themselves, which
    is how the piece's own links name them. The second heading with the same
    words gets `-1` at the end, and the third `-2`. A heading whose words have
    nothing that an id can have in it gets none. `valueOf` gives the text of a
    `${}` value, by the name that internal/md-ast.ts gave its place. */
export function ownHeadingIds(
  piece: Root,
  valueOf: (name: string) => string,
): ReadonlyMap<Element, string> {
  const idByHeading = new Map<Element, string>();
  const taken = new Set<string>();
  const walk = (nodes: readonly (RootContent | ElementContent)[]): void => {
    for (const node of nodes) {
      if (node.type !== 'element') continue;
      if (!/^h[1-6]$/.test(node.tagName)) {
        walk(node.children);
        continue;
      }
      const words = idFromWords(textOf(node, valueOf));
      if (words === '') continue;
      const id = firstFree(words, taken);
      taken.add(id);
      ownIds.add(id);
      idByHeading.set(node, id);
    }
  };
  walk(piece.children);
  return idByHeading;
}

/** GitHub's rule: small letters, dashes for the spaces, and nothing else but
    letters, digits and what joins words. The package github-slugger 2.0.0 gives
    the same for every character, except that it doesn't know the letters that
    Unicode added after version 13. */
const idFromWords = (words: string): string =>
  words
    .toLowerCase()
    .replace(/[^\p{Alphabetic}\p{M}\p{Nd}\p{Pc}\- ]/gu, '')
    .replaceAll(' ', '-');

/** A node's words, without its markup. */
function textOf(node: ElementContent, valueOf: (name: string) => string): string {
  if (node.type === 'text') return node.value;
  if (node.type !== 'element') return '';
  if (node.tagName === 'md-hole') return valueOf(String(node.properties['name']));
  return node.children.map((child) => textOf(child, valueOf)).join('');
}
