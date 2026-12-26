/* "Markdown as a value". A consumer-project calls markdown() with its
   vocabulary — which of its components render a link, an inline code span, a
   code block — and gets back two entry points over one pipeline:
   - ``md`...` `` — an inline template; `${}` values are real JS, typed by tsc
   - `compileMd(source)` — what tooling/markdown-plugin.ts wraps a `.md` file
     in, yielding the zero-param render function its sidecar declares

   The vocabulary arrives as an argument, never an import: that is the boundary
   (rules.md), and it is what lets Hardkopy stay ignorant of the
   consumer-project.

   All of this runs during prerender, so nothing here reaches a browser. The
   jsx runtime imported below is whatever fills the TSX-executor slot; the
   vocabulary declaration never names it. */
import type { ReactNode } from 'react';
import { Fragment, jsx, jsxs } from 'react/jsx-runtime';
import { toJsxRuntime, type Components } from 'hast-util-to-jsx-runtime';
import type { Element, Root } from 'hast';
import { decodePath } from '#hardkopy/internal/address.ts';
import { ownHeadingIds, startPiece } from '#hardkopy/internal/heading-id.ts';
import { joinTemplate, mdFileToHast, mdTemplateToHast } from '#hardkopy/internal/md-ast.ts';
import {
  hrefForFile,
  hrefForRooted,
  isExternalRef,
  splitFragment,
} from '#hardkopy/internal/routes.ts';

/** The consumer-project's md vocabulary: a component per markdown construct.
    Props arrive possibly-undefined; its components choose the defaults. */
export interface MdVocabulary {
  /** Every md link. href arrives resolved, as image src does: a ref that
      named a page's source file is the page's URL by the time the
      consumer-project sees it. A '/'-rooted URL has been checked, and comes
      through as written, as does one with a scheme.
      title is CommonMark's `[x](dest "title")`, when written. */
  link: (props: {
    href?: string | undefined;
    title?: string | undefined;
    children?: ReactNode | undefined;
  }) => ReactNode;
  /** Inline code spans. */
  inlineCode: (props: { children?: ReactNode | undefined }) => ReactNode;
  /** Fenced code blocks (language-tagged). */
  codeBlock: (props: { code?: string | undefined; lang?: string | undefined }) => ReactNode;
  /** Every md image; a plain <img> when the consumer-project does not take it
      over. src arrives resolved: a .md file's relative refs come through the checked
      ref map as published URLs (or data: URIs under the inline limit), and
      http(s) refs verbatim. */
  image?: (props: {
    src?: string | undefined;
    alt?: string | undefined;
    title?: string | undefined;
  }) => ReactNode;
}

type Lookup = (name: string) => ReactNode;
type RefMap = Readonly<Record<string, string>>;

/** Where a .md file's links resolve from: the file (for error messages) and
    its checked relative targets, ref without its escapes → root-relative path
    (md-transform.ts builds it). A template has none: its relative links have
    no file to resolve against and pass through, like its image refs. */
export interface MdLinkContext {
  file: string;
  targets: RefMap;
}

/** An md href as the artifact serves it: rooted refs checked as URLs of the
    site, relative refs mapped file → page → URL, everything with a scheme (and
    a bare `#fragment`, but for the ones that Piece looks at first)
    verbatim. Runs while the page renders, which is when the route table exists
    (internal/routes.ts). `raw` arrives escaped, whether the author wrote it like
    that or not, because remark-rehype escapes every address (remark-rehype
    11.1.2). */
function resolveMdHref(raw: string | undefined, links: MdLinkContext | undefined): string | undefined {
  if (raw === undefined || raw === '' || raw.startsWith('#')) return raw;
  if (isExternalRef(raw)) return raw;
  const [path, fragment] = splitFragment(raw);
  const context = `md link (${decodePath(raw)}) in ${links?.file ?? 'an md template'}`;
  if (raw.startsWith('/')) return hrefForRooted(path, context) + fragment;
  // a template's relative link has no file to resolve against (MdLinkContext)
  if (links === undefined) return raw;
  const key = decodePath(path);
  // hasOwn, because a page can be named like a member of Object.prototype
  if (!Object.hasOwn(links.targets, key)) {
    throw new Error(`${context}: nothing looked this link up — that is a fault in Hardkopy`);
  }
  return hrefForFile(links.targets[key]!, context) + fragment;
}

/** A piece of markdown, as the component that renders it gets it. */
interface PieceProps {
  hast: Root;
  /** What the hast was made from, with the words of the `${}` values. */
  text: string;
  lookup: Lookup;
  refs?: RefMap | undefined;
  links?: MdLinkContext | undefined;
}

/** The words that a `${}` value puts in the text. An element has none here,
    because its text is only known once it has rendered. */
const textOfValue = (value: ReactNode): string =>
  typeof value === 'string' || typeof value === 'number' ? String(value) : '';

export function markdown(vocabulary: MdVocabulary): {
  md: (strings: TemplateStringsArray, ...values: ReactNode[]) => ReactNode;
  compileMd: (source: string, refs?: RefMap, links?: MdLinkContext) => () => ReactNode;
} {
  const image =
    vocabulary.image ??
    ((props: { src?: string | undefined; alt?: string | undefined; title?: string | undefined }) =>
      jsx('img', props));

  /** A component, so that it runs each time that the piece is rendered. The ids of
      the headings are given out by that (internal/heading-id.ts), and a template
      at the top of a file is evaluated only once. */
  const Piece = ({ hast, text, lookup, refs, links }: PieceProps): ReactNode => {
    const ownIds = ownHeadingIds(hast, (name) => textOfValue(lookup(name)));
    const { headingId, linkedId } = startPiece(text);
    const linkable = new Set(ownIds.values());
    const heading =
      (tag: `h${1 | 2 | 3 | 4 | 5 | 6}`) =>
      ({ node, children }: { node: Element; children?: ReactNode }): ReactNode => {
        const ownId = ownIds.get(node);
        return jsx(tag, { id: ownId === undefined ? undefined : headingId(ownId), children });
      };
    /** A link to one of the piece's own headings goes to that one, and not to
        the same heading in another piece on the page. Only if the site gave the
        id to something itself, it goes there. */
    const hrefOf = (href: string | undefined): string | undefined => {
      const ownId = href?.startsWith('#') ? decodePath(href.slice(1)) : undefined;
      if (ownId === undefined || !linkable.has(ownId)) return resolveMdHref(href, links);
      const id = linkedId(ownId);
      return id === ownId ? href : `#${encodeURI(id)}`;
    };
    /* The custom carrier elements (md-hole, md-codeblock, md-img) are
       md-ast.ts's internal encoding, not JSX intrinsics, so the components map
       needs one cast — the props each entry receives are the hast properties
       set there. The hole mechanism is machinery; link/code/codeblock/image
       are the consumer-project's vocabulary. */
    const components = {
      h1: heading('h1'),
      h2: heading('h2'),
      h3: heading('h3'),
      h4: heading('h4'),
      h5: heading('h5'),
      h6: heading('h6'),
      a: ({ href, title, children }: { href?: string; title?: string; children?: ReactNode }) =>
        vocabulary.link({ href: hrefOf(href), title, children }),
      code: ({ children }: { children?: ReactNode }) => vocabulary.inlineCode({ children }),
      'md-codeblock': ({ code, lang }: { code?: string; lang?: string }) =>
        vocabulary.codeBlock({ code, lang }),
      'md-img': ({ src, alt, title }: { src?: string; alt?: string; title?: string }) =>
        image({ src: src === undefined ? undefined : (refs?.[src] ?? src), alt, title }),
      'md-hole': ({ name }: { name?: string }) => jsx(Fragment, { children: lookup(name ?? '') }),
    } as unknown as Partial<Components>;
    // passNode hands a heading its hast node, which is where its words are read
    return toJsxRuntime(hast, { Fragment, jsx, jsxs, components, passNode: true });
  };

  /** Markdown as an inline value. Values splice into prose text and inline code
      spans; they are real JavaScript, evaluated before the tag runs. Image refs
      pass through verbatim — a template lives in TSX, where the typed import
      already exists, and a relative path inside one has no file to resolve
      against. */
  const md = (strings: TemplateStringsArray, ...values: ReactNode[]): ReactNode => {
    const hast = mdTemplateToHast(joinTemplate(strings));
    const text = String.raw({ raw: strings }, ...values.map(textOfValue));
    return jsx(Piece, { hast, text, lookup: (name) => values[Number(name)] } satisfies PieceProps);
  };

  /** Compile a .md file's source to the zero-param render function the importer
      exports. Parses once, lazily. Pure markdown: no substitution points can
      exist, so the lookup is an unreachable-invariant throw. `refs` is the
      checked image ref → URL map and `links` the checked link context, both
      passed by the generated module (md-transform.ts). */
  const compileMd = (source: string, refs?: RefMap, links?: MdLinkContext): (() => ReactNode) => {
    let hast: Root | undefined;
    const lookup = (name: string): never => {
      throw new Error(`md: unexpected substitution point "${name}" in a .md file`);
    };
    return () => {
      hast ??= mdFileToHast(source);
      return jsx(Piece, { hast, text: source, lookup, refs, links } satisfies PieceProps);
    };
  };

  return { md, compileMd };
}
