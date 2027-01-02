# Lifecycle

The phases, the workflows that sequence them, and the failure contract.

This is the lifecycle of the build.
[Website lifecycle](../website-lifecycle/website-lifecycle.md) describes the chain around
it, from a site's source to a website.

## Phases

Ordered as the deployment workflow runs them; check may run any time after
generate:

1. stage — mirror the consumer-project's asset store into `out/asset-root/`, where
   stylesheet `url()` refs and asset refs point
   - the store is a folder that the consumer-project names, such as
     `asset-store/`. Filling it is the consumer-project's own job, for example
     with an npm script that syncs it from S3
   - a store key is the site tree path it serves
     (`'font/Montserrat-400.woff2'` → `out/asset-root/font/…`); an absent store
     is fatal here, a missing individual asset is fatal where its reference
     resolves
2. generate — write a sidecar for every file in `src/` that isn't code
   (`.d.md.ts`, `.d.css.ts`, `.d.jpg.ts`) into `out/sidecar/`, and those of
   the files in `public/` into `out/public-sidecar/`,
   per file, never wildcard, so every content import typechecks
   - a file whose type the site has already gets none, because a Vite plugin of the site's makes
     something of it. That's a `declare module '*.yaml'`, in one of the site's own `.d.ts` files
     or in a package that one of those has in a `/// <reference types="…" />`
   - a stylesheet that isn't plain CSS, such as a `.scss`, gets none either
3. check — tsc + eslint over the whole program
   - `build()` runs tsc itself, before it compiles anything, and stops if tsc finds a
     mistake. It uses the `typescript` and the `tsconfig.json` of the consumer-project,
     so it finds what the IDE does, and refuses a consumer-project that lacks either
     - because: Vite compiles TypeScript without checking it, so a site with a type
       error would be published. A script that a consumer-project writes itself can
       leave the check out, and nothing says so
     - tsc only checks the files that `tsconfig.json` includes. If it has `references`,
       tsc checks those projects too, each with its own settings
       ([Site anatomy](../site-anatomy/site-anatomy.md) says what that's for)
   - dev doesn't run tsc, because the IDE checks continuously
   - eslint, and tsc without a build, are an npm script of the consumer-project's own
4. compile — load the sitemap, then have Vite compile what a browser gets into
   `out/compiled/`
   - that's the stylesheets that the site and its pages list, and each file that has an
     island's function or a starter in it. Loading the sitemap loads all of them, so
     nothing else has to list them
   - each file's imports go with it: hashed output, shared chunks split
5. resolve — put everything that the site publishes into a model in memory, each
   thing with its address and its file, before any page is rendered
   - it has the pages with their routes, the redirects, the images that the source
     imports, the compiled files, `public/`, the feeds, `sitemap.xml` and `robots.txt`
   - a misdeclared route is fatal here, and so are two things in one place
   - write the text of `robots.txt`, of a meta-refresh stub per declared redirect, of
     an Atom document per declared feed, and, with a canonical base in the options,
     of `sitemap.xml` from the declared routes. All of it depends only on what the
     site declares, so a mistake in it is fatal here. Only the links in a feed are
     checked later, along with the ones on the pages. The stubs and the notFound page
     aren't in `sitemap.xml`
   - a symlink in `public/` counts as the file or folder that it leads to, and one that
     leads nowhere is fatal
6. prerender — render every page in the sitemap through the layout to
   complete HTML, the declared notFound page included
   - read each page's HTML into a tree of its elements, in the
     [hast](https://github.com/syntax-tree/hast) format. Checks look at the tree
     and not at the text, so a code sample that shows a link isn't mistaken for
     one. The text of every page is written from its tree, in a build and in dev
   - the HTML that an island's `renderInBuild` returns is written as it is, because a
     framework expects it unchanged in the browser
   - run the site's own [transforms](../transform/transform.md) on the tree, one after
     another, and then its own checks. A transform can wait for something, such as a
     file, and the page waits with it
   - give each page the addresses of its stylesheets, and each island those of its
     function's script and of the script that starts it
   - resolve page links: an md ref or a routeTo call becomes the target
     page's URL, and a target no page claims is fatal (the failure contract,
     below). The URL is the page's actual route, with the site's prefix in front
     when the site is in a folder of its domain
     ([Website lifecycle](../website-lifecycle/website-lifecycle.md))
7. compose — check the site, and write it
   - look up every address on every page, in every stylesheet, `public/` ones
     included, and in every feed: it has to lead to something in the model. A link's fragment has to
     be an id on the page that it leads to
   - check that every island can start, and look for an id that a page has twice
   - every check runs, and one error reports all that they find, along with what the
     site's own checks found. A mistake that's on many pages, such as one in the layout,
     is reported once, with a few of the pages
   - write the whole site to `out/site-next/`, and then put it in the place of
     `out/site/`. So a build that Hardkopy refuses leaves the last good site as it was,
     and so does one that can't read or write a file of the site, or that runs out of
     disk space
   - the last good site can still be lost in one way. Putting the new one in its place
     means deleting `out/site/` and moving the files there. If the disk fails then, or
     another program has one of the files open on Windows, `out/site/` isn't a whole
     site any more. The error says so, and building again puts it right
   - prints the accounting: route → emitted file → how many scripts and stylesheets it can load, and what a transform
     tried to change in an island and couldn't

The build ends at compose. Putting `out/site/` on a host is the site owner's job
and not a phase of the build:
[Website lifecycle](../website-lifecycle/website-lifecycle.md).

## Workflows and verbs

- npm scripts are the verb surface: `site:prepare`, `check`, `build`, `dev`,
  `preview`
- prepare = stage + generate. Node runs it directly, before anything is
  generated, so it cannot load the sitemap, which is a `.tsx` file.
  - Its npm script is named `site:prepare` and not `prepare`. npm runs a
    script named `prepare` during `npm install`, and stage fails on a fresh
    clone, which has no asset store yet.
- build = prepare, then Hardkopy `build()`: tsc → compile → resolve →
  prerender → compose. One shot; eslint is not inside it
- deployment workflow: clone → `npm install` → fetch the asset store → check
  → build → deploy. The check is there for eslint, because the build runs tsc
  - check and build each run prepare first.
  - Fetching the asset store and deploy are the consumer-project's own steps
    and no Hardkopy verbs.
- development workflow: prepare once, then `dev` — the same compiler in
  watch mode
  - each time dev is asked for a page, it makes the model again and renders that
    page; md/css edits regenerate sidecars
  - dev and `build` make the model from the same options, so give both the same
    ones. Dev then refuses a site if the build would refuse its model. The model in
    dev only lacks the compiled files
  - dev runs the build's checks on each page that it's asked for, and shows an error
    in place of a page that has a mistake. Only the build checks these things:
    - a page that nobody asks for
    - the stylesheets in `src/`, and an address under `/assets/`, because dev has no
      compiled files. Images are the exception, and dev checks those
    - a link's fragment, if the link leads to another page, because dev hasn't
      rendered that one
  - a feed, `sitemap.xml` or a redirect is answered with the text that the build
    writes
  - an edit to anything that a browser loads hot-updates the page or reloads it;
    errors render the overlay. A change in `public/` reloads the page too
- preview — serve `out/site/` locally from the files, with Vite's own preview
  server; the honest look at the artifact, which itself needs nothing dynamic. A
  local tool only, never a way to host a site
  ([Website lifecycle](../website-lifecycle/website-lifecycle.md))
  - the npm script builds first. Preview is used rarely — a final pass, and
    often the way a change to Hardkopy itself gets confirmed against a real
    site. A stale `out/site/` is then output from the previous machinery: it
    renders perfectly and confirms nothing, which is the one failure a last
    look cannot see. Running the script directly skips the build, which is
    what `preview()`'s own guard reports

## Failure contract

A reference is visible while writing or fatal at build. Every built failure
names its file and the nearest matching declaration where one exists, and
its phase where one phase owns it (image resolution spans host and compile,
and route-table validation spans build and dev, so those errors name ref
and importer instead).

An error says where the mistake is in the source, as near as the build can tell without
working out what the code does. Under what's wrong, it has one of these:

- `at src/page/pricing.tsx:12` is the line with the mistake. It's only used when that's
  certain. If the same mistake is in several places, each has a line
- `the <a> is at src/component/Link.tsx:2` is the element that has a wrong address, when
  the address itself comes from somewhere else
- `passed in at src/page/pricing.tsx:12` is where a component was given it, when code puts
  the address together
- `probably from:` is a guess, with the most likely line first and its source beside it. The
  build looks for the address in the code that the page is made from

Finding the place never decides whether something is a mistake. HTML that a rehype plugin
adds, and a component from an npm package, have no line of the site's to show.

- typo'd content import (`./intr.md`) — while writing: no sidecar exists,
  so tsc reports module-not-found in the editor; the build repeats it. On a
  fresh file the same error shows until generate has run (dev regenerates
  on save; `npm run site:prepare` covers a cold editor)
- broken css `url()` — fatal at `[compose]`, naming the stylesheet and the line in `src/`:
  the bundler alone only warns. A stylesheet in `public/` is checked too. A `%` that
  isn't part of an escape is fatal when the stylesheet is loaded
- island with an event that its starter doesn't have, or with props that its functions don't take — while
  writing: `on`, `props` and the function are typed together, and a plain function in the
  place of a `browserFunction` is a tsc error too
- browser function that asks for something that JSON can't hold, such as a `Date` — while
  writing: tsc refuses the function
- island that can't start — fatal at `[compose]`, naming the island and its line, if the
  page has no `<PageScript>` for its starter
- hydrating function in an ordinary `<Island>` — while writing: tsc says that it needs the
  element of a `<FunctionRenderedIsland>`. Dev doesn't run tsc, and there the browser's
  console says it
- island whose two functions use different components — only in the reader's browser, if the
  two take the same props. React says in the console that it found other HTML, and renders
  it again
- island's function that throws an error — only in the reader's browser. The console names
  the island, and the others start
- React component in an island that throws an error while it renders — only in the reader's
  browser, unless the build renders it too. React removes everything in the island, if the
  site has no error boundary there, and the console names the island
- mistake in what browser code imports — fatal at `[compile]`, naming the file and the
  import: a module of node's, a part of Hardkopy that only works in the build, or a page
- import from `#public/` of a file that isn't in `public/` — while writing, because the file has no
  sidecar, and fatal at build. Markdown gives the path, and the message has the `.md` file
- typo'd stylesheet — while writing: a page imports it, and a wrong path is a tsc error
- broken md page link — while writing: a relative link names the target
  page's source file, or a `.md` file that the page imports. The editor
  resolves both natively (completion, navigation, rename-update). When the page
  renders, the link becomes the page's URL. A link to a file that's missing, that
  isn't a page, or that could mean several, such as a `.md` file that two pages
  import, is fatal at `[compose]`. So is any other link that leads nowhere. The
  message has the `.md` file and the link as written, and one build finds them all
- broken TSX page link — while writing where the typed idiom is used
  (import the target's `export const src = import.meta;`, write
  `href={routeTo(src)}`): a deleted or moved target is a tsc error, and
  `[prerender]` fails a src that no page claims, or more than one. A raw string href is caught by
  the compose audit instead
- address that leads nowhere — `[compose]` looks up every address on a page, as a
  browser would. All failures are collected and reported in one refusal
  - It looks wherever a browser takes an address from: links, images, scripts,
    `srcset`, styles, a form's `action`, and a `<meta>` such as `og:image`. The
    link of a feed's entry is looked up in the same way.
  - What's in a `<template>` isn't checked. It isn't on the page until a script copies
    it, so placeholders such as `href="{{url}}"` are fine there. A
    `<template shadowrootmode>` isn't checked either, although a browser shows what's in
    it at once, and an island in one never starts.
  - These aren't checked: what's inside a script, an `<iframe srcdoc>`, or a file in
    `public/` that isn't a stylesheet, such as a web manifest with its icons;
    `msapplication-config`; an island's props, and attributes that aren't for
    addresses, such as `data-src`; and the `cite` of a quote, which can be the name of
    a book.
  - A relative address starts from the page that it's on. On the not-found page
    it's refused, because that page is shown at any address.
  - A page with a `<base href>` is refused, because every relative address and every
    `#fragment` on the page would start from there. For a site in a folder of its
    domain, `canonicalBase` does what a `<base>` would be for.
  - A full address that starts with one of the site's own (`siteUrls` in the
    sitemap) is looked up like any other.
  - These are fatal too: a link to a redirect's `from`, naming the real target; a
    link to a page's own file (`/about.html`), naming the page's URL; a link whose
    `#fragment` isn't an id in the target page; and a duplicate id within one page.
  - Some addresses on the site's own domain are for something that this project
    doesn't build, such as `/api/contact`. The site lists those in the sitemap's
    `externalUrls`, and an address in that list isn't looked up.
  - A link to `/sitemap.xml` is fine in a build without a `canonicalBase` too, if the
    site has `siteUrls`. That build leaves the file out, so that crawlers don't index
    a test site, and the published site has it.
- error that a page's own code throws — fatal at `[prerender]`, naming the page. The stack has
  the lines of the source
- mistake in a site's own [transform or check](../transform/transform.md) — a misspelt
  attribute, option or piece of metadata is a tsc error. One that throws an error is
  fatal at `[prerender]`, naming its place in the sitemap's list, the page and the element.
  So is one that returns something that it can't, such as TSX from a check
- HTML that a transform leaves on the page as a text (a `raw` node of hast) — fatal at
  compose, because no check can look at it
- change that a transform makes in an island that a framework rendered — printed, and not
  fatal, naming the transform and the island. The island's contents stay as they were
- typed URL without the site's prefix, on a site in a folder of its domain
  ([Website lifecycle](../website-lifecycle/website-lifecycle.md)) — fatal in the same way, and the
  message gives the URL to write instead
- address of another website — fatal if a browser couldn't use it, such as
  `https:/github.com`, `htps://github.com` or `github.com/shorn`. No server is asked whether it's there
- file in `src/` of a kind that Hardkopy doesn't know, such as a video or a PDF — fatal at
  `[load-sitemap]`, and on dev's next request, if anything uses it. The message has the lines
  that publish it ([Site anatomy](../site-anatomy/site-anatomy.md) says how it works)
  - Passing the import on as if it were an address is a tsc error
  - If only code that the browser downloads later uses the file, the build finds it at
    `[browser-compile]`, and dev doesn't
- address of a file in `src/` that nothing publishes, such as what `./kopi.svg?url` gives — fatal
  at `[compose]` when a page uses it. Only Vite's dev server has a file there
- build for an address that isn't in `siteUrls` — fatal at `[compose]`, naming the
  address
- misdeclared page identity or route — fatal before any page renders (and on
  dev's first request): a page without its `src` or its route, a not-found page
  without its `src`, a redirect whose `to` is not a declared route
- path that can't be an address of the site, for a route, a redirect or a feed — fatal
  before any page renders (and on dev's first request), saying what to write instead. It
  has to start with `/`, and can't end with one or have a `..`, a space or an escape in
  it. An address is looked up without its escapes, so nothing would lead to a page at
  `/caf%C3%A9`, and its route is `/café`
- two things in one place — fatal before any page renders (and on dev's first
  request), naming both. They can't have the same address, or end up as the same
  file, whatever they are: a page and a file in `public/`, for example, or two
  pages whose routes differ only in capitals
- unregistered route — structurally impossible to half-do: the pages list is
  the only registration, so an unlisted article is dead code; the compose
  accounting makes absence visible
- dangling image ref — while writing: a typo'd TSX image import has no
  sidecar, so tsc reports it in the editor. At build, a relative ref (TSX
  import or md `![]()`) resolves literally then against `out/asset-root/`,
  and an absolute ref (`/asset-root/…` in md, `#asset-root/…` in TSX)
  resolves in the asset root directly: dangling is fatal naming ref and
  importer (the `.md` file for prose); a relative ref existing in both
  trees is fatal as ambiguous, naming both candidates. A TSX import that starts
  with `/` is the address of a file in `public/`, or a path from the root, and is
  fatal if it's neither
- rooted md image ref outside `/asset-root/…` — fatal at transform, naming
  the `.md` file: a prose ref is relative, `/asset-root/…`, or http(s),
  nothing else. One that names code, a stylesheet or a `.md` file is refused the same way

## The build accounts for itself

- the accounting (compose, above) answers "what did my declaration become"
  in the build output, not by inspecting `out/`
- `out/` is machine-owned and disposable; nothing in it is edited, nothing
  in it is imported except sidecars via the tsconfig rootDirs overlay
