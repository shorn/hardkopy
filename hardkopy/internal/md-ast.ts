/* Markdown as a value — the shared parsing layer for the md`` tag and the .md
   importer. Deliberately JSX-free: it maps CommonMark to hast and stops there,
   so anything running on plain node can use it.

   .md files are PURE markdown — no holes, no special syntax: what renders is
   what any CommonMark renderer would show (goal.md). Parameterised prose is
   the md`` tag's job, where ${} is real JavaScript. An earlier design let .md
   files carry ${name} holes and was abandoned; vision.md has why. */
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkRehype, { type Options as RemarkRehypeOptions } from 'remark-rehype';
import type { Code, Image } from 'mdast';
import type { Element, ElementContent, Root, RootContent, Text } from 'hast';

/* Sentinels for template splicing: private-use characters cannot occur in real
   prose and have no meaning to the CommonMark grammar, so they ride through the
   parser as inert text and are spliced back out of the hast afterwards. */
const S0 = '\uE000';
const S1 = '\uE001';
const SENTINEL_RE = new RegExp(`${S0}(\\d+)${S1}`, 'g');
const SENTINEL_ANY = new RegExp(`[${S0}${S1}]`);
/** A sentinel in a link's address, where remark-rehype has escaped it like every
    other character outside ASCII (remark-rehype 11.1.2). */
const SENTINEL_ESCAPED = encodeURIComponent(S0);

/** The carrier element for a substitution point; md.tsx maps it to the value
    (the name property carries the template value's index). */
const holeEl = (index: string): Element => ({
  type: 'element',
  tagName: 'md-hole',
  properties: { name: index },
  children: [],
});

/* Fenced code becomes a carrier element with the raw source and lang as
   properties, so CodeBlock can Shiki-highlight the original string; the default
   remark-rehype <pre><code> output would bury it in encoded child text.
   Images become a carrier for the same reason: the vocabulary decides what an
   image renders as, and the ref map (md-transform's emitted imports) decides
   what src means. */
const handlers = {
  code: (_state: unknown, node: Code): Element => ({
    type: 'element',
    tagName: 'md-codeblock',
    properties: { code: node.value, lang: node.lang ?? 'text' },
    children: [],
  }),
  image: (_state: unknown, node: Image): Element => ({
    type: 'element',
    tagName: 'md-img',
    properties: { src: node.url, alt: node.alt ?? '', title: node.title ?? undefined },
    children: [],
  }),
};

const processor = unified()
  .use(remarkParse)
  .use(remarkRehype, { handlers: handlers as unknown as RemarkRehypeOptions['handlers'] });

function parseToHast(source: string): Root {
  const mdast = processor.parse(source);
  return processor.runSync(mdast);
}

/** Parse a .md file's source: pure markdown in, hast out. */
export function mdFileToHast(source: string): Root {
  return parseToHast(source);
}

interface MdNode {
  type: string;
  url?: unknown;
  children?: MdNode[];
}

/** Every url carried by the wanted node types, as written, in document order.
    The transform classifies them (md-transform.ts); this layer only knows the
    grammar. */
function collectRefs(source: string, wanted: ReadonlySet<string>): string[] {
  const refs: string[] = [];
  const walk = (node: MdNode): void => {
    if (wanted.has(node.type) && typeof node.url === 'string') refs.push(node.url);
    for (const child of node.children ?? []) walk(child);
  };
  walk(processor.parse(source) as MdNode);
  return refs;
}

/** Every image ref in a .md source. */
export function listImageRefs(source: string): string[] {
  return collectRefs(source, new Set(['image']));
}

/** Every link destination in a .md source: inline links and reference
    definitions (a `[x][ref]` link resolves through its definition's url, so
    the definition is where the destination lives). */
export function listLinkRefs(source: string): string[] {
  return collectRefs(source, new Set(['link', 'definition']));
}

/** Join an md`` template's string parts with indexed sentinels and dedent. A tag
    gets undefined for a part that has an escape in it which JavaScript doesn't
    know, such as the \x of C:\xampp. */
export function joinTemplate(strings: readonly (string | undefined)[]): string {
  if (strings.includes(undefined)) {
    throw new Error(
      'md template: a backslash in it starts an escape that JavaScript doesn\'t know, like \\x or \\u — write the backslash twice',
    );
  }
  let joined = strings[0] ?? '';
  for (let i = 1; i < strings.length; i++) {
    joined += `${S0}${i - 1}${S1}${strings[i]}`;
  }
  return dedent(joined);
}

function dedent(text: string): string {
  const lines = text.split('\n');
  while (lines.length > 0 && lines[0]!.trim() === '') lines.shift();
  while (lines.length > 0 && lines[lines.length - 1]!.trim() === '') lines.pop();
  let min = Infinity;
  for (const line of lines) {
    if (line.trim() === '') continue;
    min = Math.min(min, line.length - line.trimStart().length);
  }
  if (!Number.isFinite(min) || min === 0) return lines.join('\n');
  return lines.map((line) => line.slice(min)).join('\n');
}

/** Parse a dedented, sentinel-joined template body: hast with every sentinel in
    prose text (including inside inline code spans) spliced to a carrier element
    named by the value index. A sentinel anywhere else — a fenced code block, a
    link URL — is not a supported splice position and fails loudly. */
export function mdTemplateToHast(source: string): Root {
  const hast = parseToHast(source);
  spliceSentinels(hast);
  return hast;
}

/** One text value's sentinels replaced by the carrier elements they name. */
function splitOnSentinels(value: string): (Text | Element)[] {
  const out: (Text | Element)[] = [];
  let last = 0;
  SENTINEL_RE.lastIndex = 0;
  for (let m = SENTINEL_RE.exec(value); m !== null; m = SENTINEL_RE.exec(value)) {
    if (m.index > last) out.push({ type: 'text', value: value.slice(last, m.index) });
    out.push(holeEl(m[1]!));
    last = m.index + m[0].length;
  }
  if (last < value.length) out.push({ type: 'text', value: value.slice(last) });
  return out;
}

/* A sentinel reaching a property never passed through prose: remark put it in
   a url, a title, or a fence's raw code — none of them splice positions. */
function assertNoSentinelInProperties(node: Element): void {
  for (const [key, val] of Object.entries(node.properties)) {
    if (typeof val !== 'string') continue;
    if (!SENTINEL_ANY.test(val) && !val.includes(SENTINEL_ESCAPED)) continue;
    const where =
      node.tagName === 'md-codeblock' ? 'a fenced code block' : `<${node.tagName}> ${key}`;
    const instead = key === 'href' ? `. Make the whole link the value: \${<a href={…}>…</a>}` : '';
    throw new Error(
      `md template: a \${} value landed inside ${where} — values can only be spliced into prose text and inline code spans${instead}`,
    );
  }
}

function spliceSentinels(parent: { children: (RootContent | ElementContent)[] }): void {
  for (let i = 0; i < parent.children.length; i++) {
    const node = parent.children[i];
    if (node === undefined) continue;
    if (node.type === 'text' && SENTINEL_ANY.test(node.value)) {
      const parts = splitOnSentinels(node.value);
      if (parts.some((p) => p.type === 'text' && SENTINEL_ANY.test(p.value))) {
        throw new Error('md template: malformed splice sentinel survived parsing');
      }
      parent.children.splice(i, 1, ...parts);
      i += parts.length - 1;
      continue;
    }
    if (node.type === 'element') {
      assertNoSentinelInProperties(node);
      spliceSentinels(node);
    }
  }
}
