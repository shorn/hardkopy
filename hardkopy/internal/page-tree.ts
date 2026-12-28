/* A page as a tree of its HTML, in the hast format: every page is one of these
   between React rendering it and its text being written, in a build and in
   dev.

   Reading HTML into a tree and writing it again loses a few things (parse5
   8.1.1, hast-util-from-parse5 8.0.4, hast-util-to-html 9.0.7). The ones that a
   reader of the page would notice are put right here, each at the function that
   does it.

   An island whose markup a framework rendered is sealed: its contents are written
   exactly as they were rendered. The framework compares them with its own render when
   it hydrates, so even a lost space in a class is an error in the browser's
   console. The container has that text in an attribute, which any tool that changes
   the tree keeps. The tree has the elements too, for checks and transforms to look at,
   and changing them changes nothing on the page. */
import { isDeepStrictEqual } from 'node:util';
import type { Element, ElementContent, Root, RootContent } from 'hast';
import { fromParse5 } from 'hast-util-from-parse5';
import { toHtml } from 'hast-util-to-html';
import { parse, parseFragment, type DefaultTreeAdapterTypes as Parse5 } from 'parse5';

/** On the container of a sealed island, with its contents as the framework rendered them.
    pageText takes it off again. */
export const SEALED_ATTRIBUTE = 'data-hardkopy-sealed';
/** In front of the name of an attribute that hast would change. It makes the name one
    that hast keeps, and pageText takes it off again. */
export const EXACT_PREFIX = 'data-hardkopy-exact-';

/** The tree of a whole page's HTML, doctype included. */
export const readPage = (text: string): Root =>
  toTree(parse(text, { sourceCodeLocationInfo: true }), text);

/** What a piece of a page is inside: HTML, or a drawing, which the parser reads by other
    rules. */
export type Inside = 'html' | 'svg';

/** The nodes of a piece of a page's HTML. */
export function readFragment(text: string, inside: Inside = 'html'): RootContent[] {
  // The parser leaves these three tags out of a fragment, because a page has each of
  // them once. Under another name it keeps them, with their contents.
  const [, onlyOne] = /^<(html|head|body)[\s>]/.exec(text) ?? [];
  if (onlyOne !== undefined) {
    const renamed = text.replace(/^<|<\/(?=\w+>$)/g, '$&hardkopy-');
    const [element, ...others] = readFragment(renamed);
    return [{ ...(element as Element), tagName: onlyOne }, ...others];
  }
  if (inside === 'svg') {
    const [around] = readFragment(`<svg>${text}</svg>`);
    return (around as Element).children;
  }
  return toTree(parseFragment(text, { sourceCodeLocationInfo: true }), text).children;
}

function toTree(parsed: Parse5.Document | Parse5.DocumentFragment, text: string): Root {
  keepContents(parsed, text);
  return fromParse5(parsed) as Root;
}

/** The text of a page, and the only place that a page's tree becomes one. */
export const pageText = (tree: Root): string =>
  toHtml(forWriting(tree), { allowDangerousHtml: true }).replaceAll(` ${EXACT_PREFIX}`, ' ');

/** What holds a node's children. Hast keeps those of a <template> apart. */
export const holderOf = (parent: Root | Element): Root | Element =>
  (parent.type === 'element' && parent.content) || parent;

/** Every element in the text of a page, in document order. That includes the ones inside
    a <template>. */
export function* elementsOf(parent: Root | Element): Generator<Element> {
  for (const child of holderOf(parent).children) {
    if (child.type !== 'element') continue;
    yield child;
    yield* elementsOf(child);
  }
}

/** The elements of a page that are checked. That leaves out the contents of a <template>,
    because a browser does nothing with those until a script copies them. It does show the
    contents of one that has a shadowrootmode, and they aren't checked either. */
export const checkedElements = (parent: Root | Element): Element[] =>
  parent.children.flatMap((child) => (child.type === 'element' ? [child, ...checkedElements(child)] : []));

/** Puts back what somebody changed in a sealed island, so that the tree says what will
    be on the page. Returns the name of each island that had a change in it. */
export function restoreSealed(tree: Root): Set<string> {
  const changed = new Set<string>();
  for (const element of elementsOf(tree)) {
    const { dataIsland: name, dataHardkopySealed: text } = element.properties;
    if (typeof text !== 'string') continue;
    const rendered = readFragment(text) as ElementContent[];
    if (isDeepStrictEqual(element.children, rendered)) continue;
    element.children = rendered;
    changed.add(String(name));
  }
  return changed;
}

/** The elements whose contents parse5 (8.1.1) doesn't give as elements.
    - noscript: its contents are plain text to a browser that runs scripts. With
      scripts off they are elements, and in a <head> an <img> there ends the
      head, so whatever follows it would move to the body.
    - select: parse5 drops everything but options. Browsers now keep the rest,
      such as the <button> of a select that a site styles itself. */
const CONTENTS_TO_REREAD: ReadonlySet<string> = new Set(['noscript', 'select']);

/** Does what needs an element as it was written, which the hast tree no longer has:
    marks the attributes that hast would change, and reads the contents of the elements
    above again on their own. */
function keepContents(parent: Parse5.ParentNode, source: string): void {
  const { childNodes } = 'content' in parent ? parent.content : parent;
  for (const child of childNodes) {
    if (!('tagName' in child)) continue;
    child.attrs = child.attrs.map((attr) =>
      survives(child, attr) ? attr : { ...attr, name: EXACT_PREFIX + attr.name },
    );
    const contents = CONTENTS_TO_REREAD.has(child.tagName) ? contentsText(child, source) : undefined;
    if (contents === undefined) {
      keepContents(child, source);
      continue;
    }
    const fragment = parseFragment(contents, { sourceCodeLocationInfo: true });
    keepContents(fragment, contents);
    child.childNodes = fragment.childNodes;
  }
}

/** Whether hast gives back an attribute as it was. It takes one on a custom element
    for a standard one with nearly the same name, so 'datasource' comes back as
    'data-source', and 'checked="checked"' without its value. On the other elements,
    only 'download="download"' loses something: the name that the file is saved as. */
function survives(element: Parse5.Element, attr: Parse5.Element['attrs'][number]): boolean {
  if (!element.tagName.includes('-') && attr.name !== 'download') return true;
  const written = toHtml(fromParse5({ ...element, attrs: [attr], childNodes: [] }));
  const [again] = parseFragment(written).childNodes;
  return again !== undefined && 'attrs' in again && isDeepStrictEqual(again.attrs, [attr]);
}

/** Undefined for an element that has no end tag. */
function contentsText({ sourceCodeLocation }: Parse5.Element, source: string): string | undefined {
  const { startTag, endTag } = sourceCodeLocation ?? {};
  if (startTag === undefined || endTag === undefined) return undefined;
  return source.slice(startTag.endOffset, endTag.startOffset);
}

/** A browser drops a newline that comes straight after one of these start tags,
    as the parser did, so one that the page really starts with needs another in
    front of it. React writes that extra one too. */
const DROPS_FIRST_NEWLINE: ReadonlySet<string> = new Set(['pre', 'textarea']);

/** A copy of a node that hast-util-to-html writes without losing anything. The
    tree itself stays as it is, because these are only facts about its text. */
function forWriting<T extends Root | RootContent>(node: T): T {
  if (node.type === 'root') return { ...node, children: node.children.map(forWriting) };
  if (node.type !== 'element') return node;
  const { dataHardkopySealed: sealed, ...properties } = node.properties;
  if (typeof sealed === 'string') {
    return { ...node, properties, children: [{ type: 'raw', value: sealed }] };
  }
  const children = node.children.map(forWriting);
  const first = children[0];
  if (DROPS_FIRST_NEWLINE.has(node.tagName) && first?.type === 'text' && first.value.startsWith('\n')) {
    children.unshift({ type: 'text', value: '\n' });
  }
  return {
    ...node,
    children,
    ...(node.content === undefined ? {} : { content: forWriting(node.content) }),
  };
}
