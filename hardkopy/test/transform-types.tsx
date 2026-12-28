/* The mistakes that tsc finds in a transform or a check. Nothing runs this file. It's
   part of `npm run typecheck`, which fails if one of these stops being an error, or if
   anything else here starts to be one. */
import type { ComponentProps } from 'react';
import rehypeShiki from '@shikijs/rehype';
import type { AnyPage, Page, Sitemap, Transform } from '#hardkopy/declaration/sitemap.ts';
import {
  eachElement,
  eachLink,
  openInNewTab,
  rehypePlugin,
  within,
  type Link,
} from '#hardkopy/declaration/transform.tsx';

interface Metadata {
  title: string;
}

const onHome =
  <Metadata,>(transform: Transform<Metadata>): Transform<Metadata> =>
  (tree, page) =>
    page.route === '/' ? transform(tree, page) : undefined;

export const right = {
  pages: [],
  layout: (body) => body,
  transforms: [
    openInNewTab(<b>new tab</b>),
    rehypePlugin(rehypeShiki, { theme: 'github-dark' }),
    // The callbacks know the site's own metadata here, without a type.
    eachLink(({ props, leadsTo }) => <a title={leadsTo?.metadata.title} {...props} />),
    within('main', eachElement('h1', (props, page) => <h1 {...props} title={page.metadata.title} />)),
    // One with the site's metadata can go through a function of the site's too.
    onHome(eachLink(({ props, leadsTo }: Link<Metadata>) => <a title={leadsTo?.metadata.title} {...props} />)),
    (tree, page) => {
      if (page.route === '/') tree.children.reverse();
    },
  ],
  checks: [
    eachLink(({ url }) => (url.protocol === 'http:' ? 'should be https' : undefined)),
    within('main', eachElement('img', ({ alt }) => (alt === undefined ? 'has no alt' : undefined))),
    (_tree, page) => (page.metadata.title === '' ? ['has no title'] : []),
  ],
} satisfies Sitemap<Metadata>;

export const inAFileOfItsOwn = eachElement(
  'main',
  ({ children, ...props }: ComponentProps<'main'>, page: AnyPage<Metadata>) => (
    <main {...props}>
      {children}
      {page.metadata.title}
    </main>
  ),
);

export const wrong = [
  // @ts-expect-error a misspelt attribute
  eachLink(({ props }) => <a {...props} traget="_blank" />),
  // @ts-expect-error a misspelt piece of metadata
  eachLink(({ props, leadsTo }: Link<Metadata>) => <a {...props} title={leadsTo?.metadata.titel} />),
  // @ts-expect-error a link that can lead to something that isn't a page
  eachLink(({ props, leadsTo }: Link<Metadata>) => <a {...props} title={leadsTo.metadata.title} />),
  // @ts-expect-error a prop that the element doesn't have
  eachElement('img', ({ href, ...props }) => <img {...props} title={href} />),
  // @ts-expect-error the props of another element
  eachElement('img', (props) => <a {...props} />),
  // @ts-expect-error a misspelt element
  eachElement('mian', () => null),
  // @ts-expect-error a misspelt option of a plugin
  rehypePlugin(rehypeShiki, { thme: 'github-dark' }),
  // @ts-expect-error an option that has to be there
  rehypePlugin(rehypeShiki),
  // @ts-expect-error a page that has no route, which the not-found page doesn't
  eachElement('h1', (props, page: Page<Metadata>) => <h1 {...props} id={page.route} />),
  // @ts-expect-error a condition that isn't a change, and isn't nothing either
  eachLink(({ url, props }) => url.host === 'github.com' && <a {...props} />),
  // @ts-expect-error something to wait for
  eachLink(async ({ props }) => <a {...props} />),
];

export const wrongList: Pick<Sitemap<Metadata>, 'transforms' | 'checks'> = {
  transforms: [
    // @ts-expect-error a function that makes a transform
    openInNewTab,
    // @ts-expect-error a check
    eachLink(({ url }) => (url.protocol === 'http:' ? 'should be https' : undefined)),
    // @ts-expect-error a transform for a site with other metadata
    eachLink(({ props, leadsTo }: Link<{ author: string }>) => <a {...props} title={leadsTo?.metadata.author} />),
  ],
  checks: [
    // @ts-expect-error a transform
    openInNewTab(),
  ],
};

// @ts-expect-error a tree that's returned, and not changed
export const returnsATree: Transform = (tree) => ({ ...tree });
