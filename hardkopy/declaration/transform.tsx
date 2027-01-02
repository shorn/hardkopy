/* Transforms and checks: small functions of the site's own that run on every page. The
   site lists them in its sitemap, and a site that has no use for them needs nothing
   from this file.

     // An icon after every link to GitHub.
     const githubIcon = eachLink(({ url, props: { children, ...props } }: Link) => (
       <a {...props}>
         {children}
         {url.host === 'github.com' && <GithubIcon />}
       </a>
     ));

   How they run is in internal/page/transform.ts. */
import type { ComponentProps, JSX, ReactElement, ReactNode } from 'react';
import type { Element, Root } from 'hast';
import { unified, type Plugin } from 'unified';
import type { AnyPage, Check, Page, Problems, Transform } from '#hardkopy/declaration/sitemap.ts';
import { isOnSite } from '#hardkopy/internal/site/look-up.ts';
import { currentRender } from '#hardkopy/internal/page/render-slot.ts';
import {
  eachMatch,
  linkReader,
  named,
  outermost,
  reportWarnings,
} from '#hardkopy/internal/page/transform.ts';

/** What to put in the place of an element: TSX, `null` to take the element out, or
    nothing to leave it as it is. */
export type Replacement = ReactElement | null | undefined;

/** A link on a page. */
export interface Link<Metadata = unknown> {
  /** How the link is written, as the props of an `<a>`. */
  props: ComponentProps<'a'>;
  /** The full address that it leads to. A link to the site itself starts with the address
      that the build is for (BuildOptions.canonicalBase), or else with the website of the
      first of the sitemap's siteUrls. If the site has neither, its host is 'site.invalid'. */
  url: URL;
  /** The page of the site that it leads to, as the sitemap has it. Absent if it leads to
      anything else. */
  leadsTo?: Page<Metadata> | undefined;
}

/** A transform that changes links. `change` is called for each one, and returns what
    should be there in its place, or nothing to leave the link as it is:

      eachLink(({ props, leadsTo }) => <a title={leadsTo?.metadata.title} {...props} />)

    `props.children` is what's in the link. It can be moved or left out, but it can't be
    looked into, unless it's only text and so a string.

    It isn't called for a link whose address is wrong, because the build stops at that. */
export function eachLink<Metadata = unknown>(
  change: (link: Link<Metadata>, page: AnyPage<Metadata>) => Replacement,
): Transform<Metadata>;
/** A check of links. `check` is called for each one, and returns what's wrong with it. The
    message starts with the link:

      eachLink(({ url }) => (url.protocol === 'http:' ? 'should be https' : undefined)) */
export function eachLink<Metadata = unknown>(
  check: (link: Link<Metadata>, page: AnyPage<Metadata>) => Problems,
): Check<Metadata>;
export function eachLink(
  answer: (link: Link, page: AnyPage<unknown>) => Replacement | Problems,
): unknown {
  return named('eachLink', (tree: Root, page: AnyPage<unknown>) => {
    const linkOf = linkReader();
    return eachMatch(tree, ({ tagName }) => tagName === 'a', (props: ComponentProps<'a'>) => {
      const link = linkOf(props);
      return link && answer(link, page);
    });
  });
}

/** A transform that changes every element with one name. `change` is given how each one is
    written, as its props, and returns what should be there in its place, or nothing to
    leave the element as it is:

      eachElement('table', (props) => <div className="scroll"><table {...props} /></div>)

    `props.children` is the same as in eachLink. 'title' is only the page's title, and not
    the <title> of an SVG. */
export function eachElement<Tag extends keyof JSX.IntrinsicElements, Metadata = unknown>(
  tag: Tag,
  change: (props: ComponentProps<Tag>, page: AnyPage<Metadata>) => Replacement,
): Transform<Metadata>;
/** A check of every element with one name. `check` returns what's wrong with one. The
    message starts with its tag:

      eachElement('img', ({ alt }) => (alt === undefined ? 'has no alt' : undefined)) */
export function eachElement<Tag extends keyof JSX.IntrinsicElements, Metadata = unknown>(
  tag: Tag,
  check: (props: ComponentProps<Tag>, page: AnyPage<Metadata>) => Problems,
): Check<Metadata>;
export function eachElement<Tag extends keyof JSX.IntrinsicElements>(
  tag: Tag,
  answer: (props: ComponentProps<Tag>, page: AnyPage<unknown>) => Replacement | Problems,
): unknown {
  return named(`eachElement('${tag}')`, (tree: Root, page: AnyPage<unknown>) =>
    eachMatch(
      tree,
      // The <title> in a drawing is a label for it, and has nothing to do with the page's.
      ({ tagName }, inside) => tagName === tag && (tag !== 'title' || inside === 'html'),
      (props) => answer(props as ComponentProps<Tag>, page),
    ),
  );
}

/** A transform made from a rehype plugin, which is a tool for changing HTML that somebody
    else has written. The site installs it. Its options come after it, as the plugin's own
    documentation has them:

      rehypePlugin(rehypeShiki, { theme: 'github-dark', langs: ['ts'] })

    Many plugins are made for one article, and not for a page with a menu around it.
    `within` is for those. The build stops if the plugin gives a warning. */
export function rehypePlugin<Options extends unknown[]>(
  plugin: Plugin<Options, Root>,
  ...options: Options
): Transform {
  const name = `rehypePlugin(${plugin.name})`;
  const processor = unified().use(plugin, ...options).use(() => reportWarnings(name));
  return named(name, async (tree: Root) => {
    const changed = await processor.run(tree);
    // Most plugins change the tree that they're given, and some return another one.
    tree.children = changed.children;
  });
}

/** Runs a transform on a part of the page only: on what's in each element with one name.

      within('main', rehypePlugin(rehypeSlug))

    It does nothing on a page that has no such element. It does the same for a check. */
export function within<Metadata = unknown>(
  tag: keyof JSX.IntrinsicElements,
  transform: Transform<Metadata>,
): Transform<Metadata>;
export function within<Metadata = unknown>(
  tag: keyof JSX.IntrinsicElements,
  check: Check<Metadata>,
): Check<Metadata>;
export function within(tag: string, run: Transform | Check): unknown {
  return named(`within('${tag}', ${run.name})`, async (tree: Root, page: AnyPage<unknown>) => {
    const results: unknown[] = [];
    for (const element of outermost(tree, tag)) {
      const part: Root = { type: 'root', children: element.children };
      results.push(await run(part, page));
      element.children = part.children as Element['children'];
    }
    return results;
  });
}

/** A transform that opens links to other websites in a new tab. `icon` goes at the end of
    each of them, to say so. Give it a text that a screen reader can read out.

    It leaves a link that has a `target` of its own as it is. */
export const openInNewTab = (icon?: ReactNode): Transform =>
  named(
    'openInNewTab',
    eachLink(({ url, props: { children, ...props } }) => {
      const isWebsite = url.protocol === 'https:' || url.protocol === 'http:';
      if (!isWebsite || isOnSite(currentRender('openInNewTab').site, url)) return undefined;
      if (props.target !== undefined) return undefined;
      return (
        <a {...props} target="_blank" rel={props.rel ?? 'noopener'}>
          {children}
          {icon}
        </a>
      );
    }),
  );
