# transforms: changing every page

A transform is a small function that changes something on every page of a site, such as adding an icon to
some links. A site that doesn't need any never hears about them.

They're part of [plan.md](./plan.md). This is what the author and an LLM worked out about them, and it's built now.
What changed while it was built is at the end. The page for the site's own authors is
[Transforms and checks](/website/doc/src/page/design/transform/transform.md).

## Make up as little as possible

A transform is mostly written with things that people already know, or that they wrote themselves:

- TSX, with React's types
- `URL`, the type for an address that's built into browsers and node
- the site's own list of pages
- rehype plugins, which are existing tools for changing HTML

Hardkopy adds a few small helpers and one type, `Link`, to join those together. How it decides what to add:

- A function is cheap. It takes things that people know and gives back things that they know, so it can be
  read in a few seconds, or ignored. If something basic takes more than a line or two, add a function.
- A concept is expensive. It has to be understood before anything can be done, and it spreads into all the
  code that uses it. Only add one when somebody is stuck without it, on a real site.
- There's always a way down. A job that the helpers can't do can be done on the standard format underneath,
  which is hast.

Hardkopy also has a model of the whole site inside it, and that stays private for now. It's easy to make a part of it public when somebody needs it, and very hard to take it away again.

## Use one that exists

Often there's nothing to write. Some come with Hardkopy, and many more have been written by other people:

```ts
import { openInNewTab, rehypePlugin } from 'hardkopy/declaration/transform';
import rehypeShiki from '@shikijs/rehype';                 // from the Shiki project

transforms: [
  openInNewTab(<NewTabIcon />),                            // links to other websites
  rehypePlugin(rehypeShiki, { theme: 'github-dark' }),     // colours for code
]
```

- Hardkopy comes with transforms and helpers that are small, useful to many sites, and need nobody else's
  package. A site only gets the ones that it lists.
  - `openInNewTab` is one. It knows the site's own addresses, so a link to `https://kopi.cloud/pricing` on
    kopi.cloud stays in the same tab. The existing plugin, `rehype-external-links`, has to be told.
- Anything that needs somebody else's package is left to the site, which installs it and decides when to
  upgrade it. Colours for code are like that, because Shiki is big.
- Rehype is a family of tools for changing HTML, and Astro, Docusaurus and MDX use its plugins too.
  `rehypePlugin` turns one into a transform, and lets `tsc` check its options. Without it, a misspelt option
  gets through.
- Most plugins are written for one article, and a page has a menu too. `within('main', rehypePlugin(rehypeSlug))`
  runs one on a part of the page.

## Change every link

```tsx
const githubIcon = eachLink(({ url, props: { children, ...props } }: Link) => (
  <a {...props}>
    {children}
    {url.host === 'github.com' && <GithubIcon />}
  </a>
));
```

The function is called for each link, and returns what should be there instead: TSX, or nothing to leave the link
as it is, or `null` to take it out. It's also given the page that the link is on, as a second parameter, for the few
that need it. This is all that a `Link` has:

```ts
interface Link<Metadata> {
  props: ComponentProps<'a'>;   // React's: how the link is written
  url: URL;                     // the web's: the full address that it leads to
  leadsTo?: Page<Metadata>;     // the site's own: the page at the other end, if it's one of them
}
```

`leadsTo` is the entry that the site wrote in `sitemap.tsx`, with its metadata. So this gives every link to one
of the site's pages a tooltip with that page's title:

```tsx
const pageTitles = eachLink((link: Link<Metadata>) => (
  <a title={link.leadsTo?.metadata.title} {...link.props} />
));
```

## Change every one of something else

`eachElement` does the same for any other element. It's given how the element is written, and the page that
it's on:

```tsx
const editLink = eachElement('main', ({ children, ...props }: ComponentProps<'main'>, page: AnyPage<Metadata>) => (
  <main {...props}>
    {children}
    <a href={sourceOnGitHub(page.src)}>Edit this page</a>
  </main>
));
```

For a job that isn't about one element, such as the first "Hardkopy" on a page, a transform is given the
whole page. That's a hast tree: a published format for HTML as plain objects, and the one that rehype
plugins use.

## The order

They run in the order that they're listed, and each sees the page as the last one left it.

```ts
transforms: [
  rehypePlugin(rehypeShiki, { theme: 'github-dark' }),
  githubIcon,
  pageTitles,
]
```

- There are no default ones. A site that leaves out `transforms` has none, so adding one never turns another
  one off.
- Most can go in any order. It only matters when one looks at something that another one changes.

## Checks

A site can have its own checks, made with the same helpers, in a list of their own: `checks`. A check returns a
problem in place of TSX, and the build stops. For example, this one says which links should be https:

```ts
checks: [eachLink(({ url }: Link) => (url.protocol === 'http:' ? 'should be https' : undefined))],
```

## What was tried

- `githubIcon`, `pageTitles` and `editLink` were run together on the doc site's 15 pages, with
  `rehype-external-links` in place of `openInNewTab`. The list of pages was a stand-in, made from the built site.
- `rehypeShiki` was tried there too, and so was a check.
- `tsc` caught a misspelt attribute, a misspelt option and a misspelt piece of metadata.

## What it can't do

- Show what links to a page, because the other pages may not have been rendered yet.
- Find the file behind an address, such as to show its size beside a link. It could be added if somebody
  needs it.
- Say which `.md` file a page's text is in. So `editLink` above leads to the page's module. Hardkopy knows the
  file, and a function that gives it would be a few lines. A site can also work it out itself, if its files are named
  by a rule.

## Why hast

Nine ways to read and write HTML were tried on 87 real pages, and a real browser compared each page before and
after. Several were good enough. Hast was chosen because Hardkopy already uses it for markdown, and because
rehype plugins use it.

## What changed while it was built

- `openInNewTab` takes the icon. With a second transform for the icon, both have to ask whether a link is to another
  website, and a site can't answer that easily. It can have several addresses, and a build for a test address may
  not be told any of them.
- `within` is new. `rehype-slug` gave ids to the headings in the doc site's menu too, and an article's heading with
  the same name would then get another id. `rehype-toc`, `rehype-figure` and `rehype-sanitize` are also for one article.
- `Link` and the second parameter have the site's metadata type. The page is an `AnyPage<Metadata>`, because the
  not-found page has no route.
- A warning from a plugin stops the build. `rehype-katex` gives one for a formula that it can't read.
- A transform that changes something in a sealed island is told so by the build, in one line, and the build goes on.
- `url` starts with the first of `siteUrls` in a build that isn't given an address.
- Nine plugins from npm were tried on the doc site: the ones above, `rehype-autolink-headings`, `rehype-pretty-code`,
  `rehype-external-links` and `rehype-minify-whitespace`. So were eight transforms that a real site would have.
