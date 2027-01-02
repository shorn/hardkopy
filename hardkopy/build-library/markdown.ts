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
import { joinTemplate, mdFileToHast, mdTemplateToHast } from '#hardkopy/internal/source/md-ast.ts';
import { currentRender } from '#hardkopy/internal/page/render-slot.ts';
import type { WrittenAt } from '#hardkopy/internal/page/written.ts';
import { hrefForMarkdown } from '#hardkopy/internal/site/source-link.ts';

/** The consumer-project's md vocabulary: a component per markdown construct.
    Props arrive possibly-undefined; its components choose the defaults. */
export interface MdVocabulary {
  /** Every md link. href arrives resolved, as image src does: a ref that
      named a page's source file is the page's URL by the time the
      consumer-project sees it, and undefined if it named none, which the build
      reports. Any other address comes through as written.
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

export function markdown(vocabulary: MdVocabulary): {
  md: (strings: TemplateStringsArray, ...values: ReactNode[]) => ReactNode;
  compileMd: (source: string, refs?: RefMap, file?: string) => () => ReactNode;
} {
  const image =
    vocabulary.image ??
    ((props: { src?: string | undefined; alt?: string | undefined; title?: string | undefined }) =>
      jsx('img', props));

  const renderHast = (hast: Root, lookup: Lookup, refs?: RefMap, file?: string, template?: WrittenAt): ReactNode => {
    /* The custom carrier elements (md-hole, md-codeblock, md-img) are
       md-ast.ts's internal encoding, not JSX intrinsics, so the components map
       needs one cast — the props each entry receives are the hast properties
       set there. The hole mechanism is machinery; link/code/codeblock/image
       are the consumer-project's vocabulary. */
    const components = {
      a: ({ href, title, children, node }: { href?: string; title?: string; children?: ReactNode; node?: Element }) => {
        const at = file === undefined ? template : { file, line: node?.position?.start.line ?? 1 };
        return vocabulary.link({ href: href && hrefForMarkdown(href, file, at), title, children });
      },
      code: ({ children }: { children?: ReactNode }) => vocabulary.inlineCode({ children }),
      'md-codeblock': ({ code, lang }: { code?: string; lang?: string }) =>
        vocabulary.codeBlock({ code, lang }),
      'md-img': ({ src, alt, title }: { src?: string; alt?: string; title?: string }) =>
        image({ src: src === undefined ? undefined : (refs?.[src] ?? src), alt, title }),
      'md-hole': ({ name }: { name?: string }) => jsx(Fragment, { children: lookup(name ?? '') }),
    } as unknown as Partial<Components>;
    return toJsxRuntime(hast, { Fragment, jsx, jsxs, components, passNode: true });
  };

  /** Markdown as an inline value. Values splice into prose text and inline code
      spans; they are real JavaScript, evaluated before the tag runs. Image refs
      pass through verbatim — a template lives in TSX, where the typed import
      already exists, and a relative path inside one has no file to resolve
      against. */
  const md = (strings: TemplateStringsArray, ...values: ReactNode[]): ReactNode => {
    const hast = mdTemplateToHast(joinTemplate(strings));
    // Only a template with a link in it needs its place, which takes a while to work out.
    const hasLink = strings.some((text) => text.includes(']'));
    const template = hasLink ? currentRender('md').callerIn(new Error().stack ?? '') : undefined;
    return renderHast(hast, (name) => values[Number(name)], undefined, undefined, template);
  };

  /** Compile a .md file's source to the zero-param render function the importer
      exports. Parses once, lazily. Pure markdown: no substitution points can
      exist, so the lookup is an unreachable-invariant throw. `refs` is the
      checked image ref → URL map and `file` the .md file, as a path from the root,
      which its links start from. Both are passed by the generated module
      (md-transform.ts). A template has neither: its relative links and image refs
      have no file to resolve against, and pass through. */
  const compileMd = (source: string, refs?: RefMap, file?: string): (() => ReactNode) => {
    let hast: Root | undefined;
    return () => {
      hast ??= mdFileToHast(source);
      return renderHast(
        hast,
        (name) => {
          throw new Error(`md: unexpected substitution point "${name}" in a .md file`);
        },
        refs,
        file,
      );
    };
  };

  return { md, compileMd };
}
