# Transforms and checks

A transform is a small function of the site's own that changes something on every
page, such as adding an icon to some links. A check is one that looks for something
wrong. A site lists them in its sitemap, and one that lists none has none: Hardkopy
never adds any by itself. Nothing else in these docs needs them.

These are the ones that this site has:

```tsx
import rehypeShiki from '@shikijs/rehype';
import { openInNewTab, rehypePlugin } from 'hardkopy/declaration/transform';

export default {
  pages,
  layout,
  transforms: [
    // links to other websites, and an icon to say so
    openInNewTab(<NewTabIcon />),
    // colours for code
    rehypePlugin(rehypeShiki, { theme: 'github-dark', langs: [], lazy: true }),
  ],
  checks: [checkRepoLinks],
} satisfies Sitemap<Metadata>;
```

- They run on every page, the not-found page included, in dev and in a build.
- The transforms run first, in the order that they're listed. Each gets the page as
  the last one left it.
- Then the page is checked, by Hardkopy and by the site's own checks. So a broken link
  that a transform adds stops the build like any other.

## Change every link

`eachLink` calls a function for each link on a page, and puts what it returns in the
place of the link. This one adds an icon to every link to GitHub:

```tsx
import { eachLink, type Link } from 'hardkopy/declaration/transform';

const githubIcon = eachLink(({ url, props: { children, ...props } }: Link) => (
  <a {...props}>
    {children}
    {url.host === 'github.com' && <GithubIcon />}
  </a>
));
```

- `props` says how the link is written. It's what React gives an `<a>`, so `tsc`
  finds a misspelt attribute.
- `url` is the full address that the link leads to, as a `URL`, which browsers and
  node have built in.
- `leadsTo` is the page at the other end, as the sitemap has it, if it's one of the
  site's own. With the type `Link<Metadata>`, `leadsTo?.metadata.title` is checked too.
- The page that the link is on is a second parameter.
- The function returns TSX, or nothing to leave the link as it is, or `null` to take it
  out. Most functions only have something to do for some links, and it's normal to return
  nothing for the others. It's faster too, because React doesn't have to write those again.
- `children` is what's in the link. It can be moved, wrapped or left out. If it's only
  text, it's a string. If there's anything else in it, such as a `<code>`, the function
  can't look into it or read its text: it goes back on the page as it was. A function
  that's given the whole page can, and there's one below.

## Change every one of something else

`eachElement` does the same for any other element. The function gets its props, and the
page:

```tsx
import type { ComponentProps } from 'react';
import { eachElement } from 'hardkopy/declaration/transform';

// a wide table gets a scrollbar of its own on a phone
const scrollTable = eachElement('table', (props: ComponentProps<'table'>) => (
  <div className="scroll">
    <table {...props} />
  </div>
));
```

- `eachElement('title', …)` is for the title of the page. It isn't called for the
  `<title>` in an SVG, which is a label for the drawing.
- Don't change the `src` or `loading` of an image this way. When React renders an image
  that isn't lazy, it puts a `<link rel="preload">` for it in the `<head>`, so the browser
  has asked for the file before it sees what a transform did. Change those where the image
  is written: in the component, or in the `image` of the
  [md-vocabulary](../model/model.md).

A transform in a file of its own doesn't know the site's metadata, so it says so. The
page has the type `AnyPage`, because the not-found page has no route:

```tsx
import type { AnyPage } from 'hardkopy/declaration/sitemap';
import type { Metadata } from '#src/metadata.ts';

const description = eachElement(
  'main',
  ({ children, ...props }: ComponentProps<'main'>, page: AnyPage<Metadata>) => (
    <main {...props}>
      {children}
      <p>About this page: {page.metadata.description}</p>
    </main>
  ),
);
```

## Use one that exists

[Rehype](https://github.com/rehypejs/rehype) is a family of tools for changing HTML, and
other site generators use its plugins too. `rehypePlugin` makes a transform from one. The
site installs the plugin, and decides when to upgrade it.

- The plugin's options come after it, and `tsc` checks them.
- Most plugins are written for one article, and not for a page with a menu around it.
  For example, `rehype-slug` gives an id to every heading, those in the menu included.
  `within` runs a transform on what's inside one element:

  ```tsx
  within('main', rehypePlugin(rehypeSlug)),
  ```

  It does nothing on a page that has no such element, and doesn't say so.

- A plugin can report that something is wrong and go on, as `rehype-katex` does with a
  formula that it can't read. That stops the build, because nobody would see it
  otherwise. If you don't mind what it warns about, look for an option of the plugin's that
  says so. For example, `rehype-highlight` warns about code in a language that it doesn't
  know, and `{ plainText: ['mermaid'] }` tells it to leave that one alone.
- Some plugins leave HTML in the tree as a text, for another plugin to read. The build
  stops at that, because it couldn't check what's in it. Put
  `rehypePlugin(rehypeRaw)`, from the package `rehype-raw`, after a plugin like that.

Hardkopy only has one transform that's ready to use, `openInNewTab`. It has to be in
Hardkopy, because it needs to know all of the site's own addresses.

### Colours for code

Code gets its colours from [Shiki](https://shiki.style), with the plugin
`@shikijs/rehype`. It looks for code that says which language it's in, so the
[md-vocabulary](../model/model.md) has to write that:

```tsx
codeBlock: ({ code, lang }) => (
  <pre>
    <code className={`language-${lang}`}>{code}</code>
  </pre>
),
```

With `langs: []` and `lazy: true`, the plugin loads each language when a page has code in
it, and stops the build at one that Shiki doesn't know. With a list of languages in `langs`
and no `lazy`, code in any other language is left without colours, and nothing says so.

## Change something else

A transform is really a function that's given the whole page, as a tree of its HTML in
the [hast](https://github.com/syntax-tree/hast) format, and changes that tree. The
functions above make one. For a job that isn't about each element of one kind, write it
yourself. This one gives a style to the first "Hardkopy" on a page, with two packages
that are made for hast:

```tsx
import { findAndReplace } from 'hast-util-find-and-replace';
import { h } from 'hastscript';
import type { Transform } from 'hardkopy/declaration/sitemap';

const firstName: Transform = (tree) => {
  let isDone = false;
  findAndReplace(tree, [
    'Hardkopy',
    () => {
      if (isDone) return false; // leaves the text as it is
      isDone = true;
      return h('b.name', 'Hardkopy');
    },
  ]);
};
```

- It goes in the list as `within('main', firstName)`, or the first one is in the menu.
- The page is the second parameter here too. So a function can call another transform on
  some of the pages only:

  ```tsx
  const inBlog =
    <Metadata,>(transform: Transform<Metadata>): Transform<Metadata> =>
    (tree, page) =>
      page.route?.startsWith('/blog/') ? transform(tree, page) : undefined;
  ```

- It can be async, and then the page waits for it.

## Checks

The same functions make a check. It returns what's wrong, as text, in place of TSX:

```tsx
const imageText = eachElement('img', ({ alt }: ComponentProps<'img'>) =>
  alt === undefined ? 'has no alt' : undefined,
);
```

- The build stops, and the problem is in the same report as the ones that Hardkopy finds.
  The message starts with the element, or with the link and its `.md` file:
  `/pricing: <img src="/logo.svg"> has no alt`. A mistake that's on many pages is there
  once.
- Return a list to report several problems, or nothing if there are none.
- A check of the whole page is a function that's given the tree and the page. For
  something about a page's metadata, the page is enough:

  ```tsx
  const longDescription: Check<Metadata> = (_tree, { metadata }) =>
    metadata.description.length > 160 ? 'the description is too long' : undefined;
  ```

- The check on this site is about its links to files on GitHub. Hardkopy doesn't look at
  other websites, but those files are in the same repo as the site:
  [repo-link.ts](https://github.com/shorn/hardkopy/blob/main/website/doc/src/repo-link.ts).

## A transform, or the md-vocabulary?

Both can change how a link is written.

- The md-vocabulary says how markdown is written as HTML. Its components get what the
  markdown says, such as the language of a block of code, and nothing about the page. Use
  it for something that's only about markdown.
- A transform sees the finished page. It doesn't know what came from markdown, so it
  changes a link in the menu too, or one from a component. Use it for something that's
  true of the whole site, or that needs the address of a link or the page that it's on.

## What a transform can't do

- It can't change what's inside an island that React or another framework rendered. The
  framework compares that with its own render in the browser, and has to find it
  unchanged. The build puts it back, and then prints which transform tried it, and in
  which island. To have the change there too, make it in the island's own component.
  - That includes something put around the contents, inside the island's
    `<div data-island>`. Put it around that `<div>`.
- It can't show what links to a page, because the other pages may not be rendered yet.
- `eachLink` isn't called for a link with a wrong address. The build stops at that one
  anyway. A check doesn't get it either, so one link isn't reported twice.

## Addresses

- `url` of a link to the site itself starts with the address that the build is for, the
  `canonicalBase`. If a build isn't given one, it starts with the website of the first of
  the sitemap's `siteUrls`. A site with neither is at `https://site.invalid`, which is
  nobody's address.
- The not-found page is shown at any address, so a link to `#top` on it has no full one.
  Its `url` is that of `/404#top`.

## When something goes wrong

- An error in a transform or a check stops the build. The message has the place in the
  list, the page, and the element:
  `transforms[1] (eachLink) failed on /pricing: link /help: Cannot read properties of undefined`.
- A message about a link whose address was changed by a transform has the page, the new
  address and the line of the transform, and not the `.md` file that the link is in.
- The build doesn't run `tsc`, so run that to find a misspelt attribute or option
  ([Build lifecycle](../lifecycle/lifecycle.md)).
