/* What runs a site's own transforms and checks, and what the helpers that make them
   (declaration/transform.tsx) are built on.

   A transform is given a page's tree, and what a helper's callback returns is TSX. So
   an element is turned into the props that TSX has for it, and React writes what comes
   back as HTML, which is read into the tree by the function that reads a page
   (internal/page-tree.ts). Two things don't take that way, and are put back afterwards:
   the element's children, which have a stand-in, and the attributes that the callback left
   alone. */
import {
  Children,
  cloneElement,
  createElement,
  Fragment,
  isValidElement,
  type ComponentProps,
  type ReactElement,
  type ReactNode,
} from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { isDeepStrictEqual } from 'node:util';
import type { Element, ElementContent, Properties, Root, RootContent } from 'hast';
import { toJsxRuntime } from 'hast-util-to-jsx-runtime';
import type { Transformer } from 'unified';
import type { Check, Transform } from '#hardkopy/declaration/sitemap.ts';
import type { Link } from '#hardkopy/declaration/transform.tsx';
import { fullUrl } from '#hardkopy/internal/address.ts';
import { linkName } from '#hardkopy/internal/check-address.ts';
import { lookUp, urlOfPage } from '#hardkopy/internal/look-up.ts';
import type { Problem } from '#hardkopy/internal/model.ts';
import {
  elementsOf,
  EXACT_PREFIX,
  holderOf,
  pageText,
  readFragment,
  restoreSealed,
  type Inside,
} from '#hardkopy/internal/page-tree.ts';
import { currentRender, type Render } from '#hardkopy/internal/render-slot.ts';
import { pageLabel } from '#hardkopy/internal/routes.ts';

/* ---- running them ------------------------------------------------------- */

/** Runs the site's transforms on the page that's being made, one after another. Returns
    what each tried to change and couldn't. */
export async function runTransforms(tree: Root): Promise<Problem[]> {
  const { site, page, problems } = currentRender('a transform');
  const where = pageLabel(page);
  const unchanged: Problem[] = [];
  for (const [i, transform] of (site.sitemap.transforms ?? []).entries()) {
    await run('transforms', i, transform, tree);
    for (const island of restoreSealed(tree)) {
      unchanged.push({
        where,
        what:
          `${nameInList('transforms', i, transform)} can't change what's in the island "${island}", because its ` +
          "framework expects to find that in the browser as it rendered it — make the change in the island's own code",
      });
    }
  }
  problems.push(...unreadHtml(tree).map((what) => ({ where, what })));
  return unchanged;
}

/** Some plugins put HTML into the tree as a text, for another one to read. If none does,
    that text is all that the checks would see. */
const unreadHtml = (tree: Root): string[] =>
  [tree, ...elementsOf(tree)]
    .flatMap((parent): RootContent[] => holderOf(parent).children)
    .flatMap((node) => (node.type === 'raw' ? node.value : []))
    .map(
      (html) =>
        `a transform left this HTML as a text, so it can't be checked: ${html.trim().slice(0, 60)} — read it with ` +
        'rehypePlugin(rehypeRaw), from the package rehype-raw, after that transform',
    );

/** Runs the site's checks on the page that's being made. */
export async function runSiteChecks(tree: Root): Promise<void> {
  const { site, page, problems } = currentRender('a check');
  for (const [i, check] of (site.sitemap.checks ?? []).entries()) {
    const found = await run('checks', i, check, tree);
    problems.push(...found.map((what) => ({ where: pageLabel(page), what })));
  }
}

/** Calls one of the site's own functions, and returns what it found to be wrong. An error
    there says where that was. */
async function run(list: Render['list'], i: number, call: Transform | Check, tree: Root): Promise<string[]> {
  const render = currentRender(list);
  render.list = list;
  try {
    return problemsIn(await call(tree, render.page.declared), list);
  } catch (err) {
    throw explained(`[prerender] ${nameInList(list, i, call)} failed on ${pageLabel(render.page)}`, err);
  }
}

/** The problems that a check returned. Refuses anything else, and anything at all from a
    transform. tsc finds these mistakes first, but a build doesn't run tsc. */
function problemsIn(result: unknown, list: Render['list']): string[] {
  const found = [result].flat(Infinity).filter((it) => it !== undefined);
  const wrong = found.find((it) => list === 'transforms' || typeof it !== 'string');
  if (wrong === undefined) return found as string[];
  if (typeof wrong === 'function') {
    throw new Error(
      "it returned a function, so it's one that makes others — call it, as in openInNewTab(), or give it to " +
        "rehypePlugin if it's a rehype plugin",
    );
  }
  const what = isValidElement(wrong) ? 'TSX' : typeof wrong === 'string' ? `"${wrong}"` : String(wrong);
  const right =
    list === 'transforms'
      ? 'a transform returns nothing. A function for eachLink or eachElement returns one piece of TSX, null or ' +
        "nothing. If it says what's wrong with a page, it goes in checks"
      : 'a check returns text or nothing. If it changes the page, it goes in transforms';
  throw new Error(`it returned ${what}, and ${right}`);
}

const nameInList = (list: Render['list'], i: number, { name }: Transform | Check): string =>
  `${list}[${i}]${name === '' ? '' : ` (${name})`}`;

/** Gives the function that a helper returns a name, for the errors. */
export const named = <F extends object>(name: string, helper: F): F =>
  Object.defineProperty(helper, 'name', { value: name });

/** An error that says where it was. It keeps the stack of the one that was thrown, because
    that has the line in the site's file. */
function explained(what: string, err: unknown): Error {
  const { message, stack = '', cause } = err instanceof Error ? err : new Error(String(err));
  // Node prints a cause that's undefined too.
  const error = new Error(`${what}: ${message}`, cause === undefined ? {} : { cause });
  error.stack = `Error: ${error.message}\n${stack.split('\n').filter((line) => /^\s+at /.test(line)).join('\n')}`;
  return error;
}

/* ---- each element ------------------------------------------------------- */

type Props = Record<string, unknown>;

/** Marks the stand-in for an element's children. It's a <template>, because a browser's
    parser takes one wherever an element can be, such as between the rows of a table. */
const CHILDREN_ATTRIBUTE = 'data-hardkopy-children';
/** Is one of the props that a callback gets, so it shows which element it put them on. */
const PROPS_ATTRIBUTE = 'data-hardkopy-props';

/** Calls `answerTo` with the props of each element that matches, in document order. TSX,
    or `null`, goes in the place of the element, if this is a transform. Returns all other
    answers, for `problemsIn` to look at. An element in a <template> counts too, because a script
    can put it on the page. One that came from `answerTo` doesn't. */
export function eachMatch(
  tree: Root,
  matches: (element: Element, inside: Inside) => boolean,
  answerTo: (props: Props) => unknown,
): unknown[] {
  const render = currentRender('a transform');
  const others: unknown[] = [];

  const replacementFor = (element: Element, inside: Inside): RootContent[] | undefined => {
    try {
      const answer = answerTo(propsOf(element, inside));
      if (render.list === 'transforms' && answer === null) return [];
      if (render.list === 'transforms' && isValidElement(answer)) return readFragment(htmlOf(answer), inside);
      for (const it of [answer].flat()) {
        others.push(typeof it === 'string' ? `${nameOf(element, render)} ${it}` : it);
      }
      return undefined;
    } catch (err) {
      throw explained(nameOf(element, render), err);
    }
  };

  const visit = (parent: Root | Element, inside: Inside): void => {
    parent.children = parent.children.flatMap((child: RootContent): RootContent[] => {
      if (child.type !== 'element') return [child];
      const replacement = matches(child, inside) ? replacementFor(child, inside) : undefined;
      visit(holderOf(child), insideOf(child, inside));
      return replacement === undefined ? [child] : withOriginal(replacement, child, inside);
    }) as ElementContent[];
  };
  visit(tree, 'html');
  return others;
}

/** A <foreignObject> is how a drawing has HTML in it. */
const insideOf = ({ tagName }: Element, inside: Inside): Inside =>
  tagName === 'svg' ? 'svg' : tagName === 'foreignObject' ? 'html' : inside;

/** How an element is written, as the props that TSX has for it. */
function propsOf(element: Element, inside: Inside): Props {
  const written = toJsxRuntime(
    { ...element, children: [] },
    {
      Fragment,
      jsx: (_type, props) => props as never,
      jsxs: (_type, props) => props as never,
      space: inside,
      tableCellAlignToStyle: false,
      ignoreInvalidStyle: true,
    },
  ) as Props;
  const props = Object.entries(written).map(([name, value]) => [name.replace(EXACT_PREFIX, ''), value]);
  return { ...Object.fromEntries(props), [PROPS_ATTRIBUTE]: true, children: childrenOf(element) };
}

/** An element's children, as TSX gets them: their text if there's nothing else, and
    otherwise the stand-in. */
function childrenOf(element: Element): ReactNode {
  const { children } = holderOf(element);
  if (children.length === 0) return undefined;
  const texts = children.flatMap((child) => (child.type === 'text' ? child.value : []));
  if (texts.length === children.length) return texts.join('');
  return createElement('template', { [CHILDREN_ATTRIBUTE]: true });
}

/** The HTML of some TSX. In a <noscript>, React writes everything where it is. Elsewhere
    it moves a <title> or a <meta> to the front, and adds a <link> that preloads an <img>
    (react-dom 19.2.7). */
function htmlOf(element: ReactElement): string {
  const render = currentRender('a transform');
  // Each call makes the same ids for useId, and they're all for one page.
  const identifierPrefix = `t${render.pieceCount++}`;
  const html = renderToStaticMarkup(createElement('noscript', null, withWholeText(element)), { identifierPrefix });
  return html.slice('<noscript>'.length, -'</noscript>'.length);
}

/** The text of <title>{children} | Kopi</title> is in two parts, and React writes nothing
    for a <title>, a <style> or a <script> like that (react-dom 19.2.7). So the parts are
    joined, in every element that a callback writes. */
function withWholeText(node: ReactNode): ReactNode {
  if (!isValidElement<{ children?: ReactNode }>(node)) return node;
  if (typeof node.type !== 'string' && node.type !== Fragment) return node;
  const children = Children.toArray(node.props.children);
  if (children.length === 0) return node;
  const isText = children.every((child) => typeof child === 'string' || typeof child === 'number');
  return cloneElement(node, {}, ...(isText ? [children.join('')] : children.map(withWholeText)));
}

/** Puts back what's the original's own: its children, in the place of the stand-in, and the
    attributes that the callback left alone. If the stand-in is there twice, the second
    time gets a copy. */
function withOriginal(replacement: RootContent[], original: Element, inside: Inside): RootContent[] {
  const asGiven = createElement(original.tagName, propsOf(original, inside));
  const [rewritten] = readFragment(htmlOf(asGiven), inside) as [Element];
  let isUsed = false;
  const putBackIn = (parent: Root | Element): void => {
    parent.children = parent.children.flatMap((child: RootContent): RootContent[] => {
      if (child.type !== 'element') return [child];
      if (child.properties['dataHardkopyChildren'] !== undefined) {
        const { children } = holderOf(original);
        const own = isUsed ? structuredClone(children) : children;
        isUsed = true;
        return own;
      }
      if (child.properties['dataHardkopyProps'] !== undefined) {
        child.properties = withUnchanged(child.properties, original.properties, rewritten.properties);
      }
      putBackIn(holderOf(child));
      return [child];
    }) as ElementContent[];
  };
  const root: Root = { type: 'root', children: replacement };
  putBackIn(root);
  return root.children;
}

/** What a callback answered, with the original of each attribute that's only what React
    makes of it. React leaves out or changes many that HTML can have, such as nowrap,
    onclick, and the `for` of a custom element (react-dom 19.2.7). If it leaves one out, that
    looks the same as a callback that took it out, and the attribute stays. */
function withUnchanged(answered: Properties, original: Properties, rewritten: Properties): Properties {
  const names = Object.keys({ ...answered, ...original });
  return Object.fromEntries(
    names.flatMap((name) => {
      const source = isDeepStrictEqual(answered[name], rewritten[name]) ? original : answered;
      return source[name] === undefined ? [] : [[name, source[name]]];
    }),
  );
}

/** What a message calls an element: a link as the checks call it, and anything else by
    its start tag. */
function nameOf(element: Element, page: Render): string {
  const { dataHardkopySealed: _contents, ...properties } = element.properties;
  if (element.tagName === 'a' && typeof properties['href'] === 'string') return linkName(properties['href'], page);
  const text = pageText({ type: 'root', children: [{ ...element, properties, children: [] }] });
  // An image can be all in its src.
  return text.replace(/<\/[^>]*>$/, '').replace(/"([^"]{60})[^"]+"/g, '"$1…"');
}

/* ---- for one helper each ------------------------------------------------- */

/** Gives the Link of an `<a>` with an href. None for an address that's wrong. */
export function linkReader(): (props: ComponentProps<'a'>) => Link | undefined {
  const { site, page } = currentRender('eachLink');
  const from = urlOfPage(site, page);
  return (props) => {
    if (props.href === undefined) return undefined;
    const { url, item, problem } = lookUp(site, props.href, from);
    if (problem !== undefined) return undefined;
    // Only a #fragment on the not-found page has no url here. That page is shown at any
    // address, and this one stands for all of them.
    const full = url ?? new URL(props.href, fullUrl('/404', site.addresses[0]));
    return { props, url: full, leadsTo: item?.kind === 'page' ? item.declared : undefined };
  };
}

/** The elements with one name that aren't inside another one of them. */
export const outermost = (parent: Root | Element, tag: string): Element[] =>
  parent.children.flatMap((child) => {
    if (child.type !== 'element') return [];
    return child.tagName === tag ? [child] : outermost(child, tag);
  });

/** Gives the plugin's warnings to the check of the page. Otherwise nobody sees them. */
export const reportWarnings =
  (name: string): Transformer<Root> =>
  (_tree, { messages }) => {
    const { page, problems } = currentRender(name);
    for (const { fatal, reason, cause } of messages) {
      // A message that isn't a warning, only information, has no `fatal`.
      if (fatal !== false) continue;
      const why = cause instanceof Error ? `: ${cause.message}` : '';
      problems.push({ where: pageLabel(page), what: `${name}: ${reason}${why}` });
    }
  };
