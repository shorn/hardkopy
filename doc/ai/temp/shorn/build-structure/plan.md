# plan: Hardkopy knows the whole site before it writes any of it

The author accepted this on 2026-12-27. `/doc/ai/skill/plan-writing/skill.md` says how to act on a plan.

[ruled-out.md](./ruled-out.md) has the ideas that were tried and dropped, and why. Read it before designing
anything, because most of them look good at first.

## The problem

Today each step of the build writes its own files into `out/site/`, over whatever is there. Nothing ever
holds the whole site, so nothing can check it. Broken images are published, a file in `public/` can be
silently replaced, and a build that fails can have deleted the last good site.
[unstructured-build.md](../doc-intro/unstructured-build.md) has more.

## The goal

The build makes a model of the site in memory: its pages, images and other files, and what links to what. It
checks the model, and only then writes anything.

- A build that's refused leaves the last good site alone.
- Two things can't have the same address, or end up as the same file. The error names both.
- An address that leads nowhere stops the build, wherever it is: a link, an image, a script or a stylesheet.
- A site can use an SVG like any other image.
- A page's file can be anywhere, with any name. Two pages can share a folder.
- A markdown link can name the `.md` file of another page, such as `./why.md`, so it works on GitHub too. It
  can't name a folder any more. The author agreed to that on 2026-12-27.
- A site can change every page with small functions of its own, called transforms, and add its own checks.

## What changes for a site

Every page says its route. Hardkopy doesn't work it out from a file or folder name any more:

```ts
pages: [
  { route: '/', ...home },
  { route: '/intro/why', ...why },
]
```

A site that wants routes from file names calls a function that comes with Hardkopy,
`withRoutesFromFiles`.

A site lists the addresses that it uses on its own domain and doesn't build. Any others stop the build:

```ts
export const externalUrls = { contactApi: '/api/contact' };

<form action={externalUrls.contactApi}>
```

It also lists every address that it's published at, such as `https://kopi.cloud` and
`https://test.kopi.cloud`. So a full link to its own pages gets checked, in every build.

A site can list transforms, such as one that opens links to other websites in a new tab. They run on every
page after it's rendered, and before the checks. [transform.md](./transform.md) has the idea, with examples:

```ts
transforms: [openInNewTab(<NewTabIcon />), githubIcon],
checks: [linksAreSecure],
```

Its own checks run beside Hardkopy's. Colours for code are a transform. Hardkopy doesn't depend on Shiki any more, and
a site that wants colours installs it.

Two names change, because the old ones confused the author and would confuse anyone new. This was decided on
2026-12-27, and nothing accepts the old names any more:

- `shell` is now `layout`: the function that writes the HTML around every page.
- `pack` is now `bundle`: the scripts and styles that a page loads. That's the field, and also the function in
  `hardkopy/declaration/bundle`. The type `PackAssets` is `BundleAssets`.
  - Hardkopy used to call what Vite makes from all of them the bundle. That's called compiled now, as in
    `compileBundles`, `out/compiled/` and `[compile]` in an error.

## Decisions

- **The model is private.** A site describes itself in `sitemap.tsx`, as now. The model can then change
  without breaking a site.
- **Conventions are functions that a site calls.** Hardkopy never works anything out from a name by itself.
- **There's one way to build.** Every page becomes a tree of HTML elements, and is written from that. It
  doesn't depend on which features a site uses. The tree is hast, which Hardkopy already uses for markdown.
- **Everything that has an address is known before any page is rendered.** So a mistake in the addresses is
  found early, and a page can use them.
- **Hardkopy's own checks are ordinary functions that are given the model**, and so are `sitemap.xml` and the
  feeds. A site's transforms and checks plug in at the same places.
- **A transform is made from what people already know**: TSX, `URL`, the site's own pages and existing rehype
  plugins. Hardkopy adds small functions to join those up, and as few new concepts as it can.
- **A file in `public/` is published at exactly its own name**, because somebody else may have asked for that
  name. `public/google123.html` is at `/google123.html`.
- **Links to other websites don't have to be listed.** The build only checks that they're well formed.

## How the author knows that it worked

- [compare-builds.ts](./compare-builds.ts) builds the doc site, hello-world and all of Hardkopy's test sites,
  before and after a change, and lists every difference. Each difference is one that this plan asks for.
- Before any of it, the doc site gets a page with an SVG, a small script, a feed and a redirect. So there's a
  real site that uses them, and that people can look at.
- Hardkopy's existing tests pass. A test only changes if this plan changes what it tests.
- The bugs in [bug.md](./bug.md), and numbers 6, 25, 26, 27, 44 and 45 in
  [problem.md](../doc-for-people/problem.md), happen before the work and not after it.

It's reviewed and merged in parts, and each one leaves Hardkopy working. Writing pages from a tree is the first,
because it changes the text of every page, and nothing after it has to. Transforms are the last, but the model
is only right if they fit it. So the work isn't done until the doc site uses them, for its colours and for its
links to other websites.

## Traps

- A symlink in `public/` is copied today, but the code that lists `public/` leaves it out.
- Two images with the same name and contents, in different folders, become one file. That isn't a clash.
- `/my%20logo.svg` is the right address for `my logo.svg`.
- A relative address on the not-found page leads somewhere different at every address.
- A transform can't change what's inside an island that React or another framework rendered, because the
  framework expects to find it unchanged in the browser. The build writes those contents exactly as they were
  rendered. A build that a transform tries this in goes on, and prints which transform and which island it was.

## Not in this plan

- Changing kopi.cloud. It stays on an older Hardkopy until the author moves it.
- Search, and an asset pipeline.
- Running `tsc` in the build.
- A new name for the sitemap. It keeps the one that it has, and [ruled-out.md](./ruled-out.md) says why.
