# Design overview

Hardkopy is a minimal set of shims that make the app-dev's own
tools — typechecker, bundler, editor — treat a website as a typed
program, compiled to a fully static, self-contained artifact: no server,
and JavaScript only where a page opts in.

The aim is the developer experience of writing a type-safe program in
your IDE — whichever one you use, no plugins, no customisation: every
reference (a content import, a page, a css `url()`, an island's function)
completes, navigates and validates as you type, and the build checks it
all again; a broken reference never reaches the artifact. Built by
leverage, not invention: no new compiler, no bespoke build chain, and
deliberately little Hardkopy to learn — the whole JavaScript/TypeScript
ecosystem supported Hardkopy before it existed, because a
consumer-project, the project that depends on Hardkopy and builds a site
with it, is ordinary TypeScript, node and Vite. Every name says which side
it lives on: build-time in node, or runtime in the browser.

Hardkopy is for publishing websites — landing pages, documentation,
articles, marketing sites: the things app-devs don't usually get paid
to build, don't really want to do - but sometimes have to do anyway.
It assumes you already live in the JavaScript/TypeScript ecosystem —
Hardkopy is aimed at app-devs, not content authors or web-dev framework
users, and it does nothing to soften the ecosystem for newcomers.
Publishing means a self-contained artifact: a directory of files with
no runtime dependence on anyone else's service — fonts, images and
scripts ship in the artifact, which is what the asset pipeline exists
for. The artifact is not a website yet: the site's own hosting turns it
into one, and [Website lifecycle](./website-lifecycle/website-lifecycle.md) says what
that takes.

Deliberately nothing else: Hardkopy doesn't compete with application
frameworks, and the more app-like a site gets, the less it fits. A
real app wants React or the like; stretching Hardkopy toward broad
use-cases would compromise the one it serves.

## Orientation

- the consumer-project declares its site in one value: the sitemap
  (`src/sitemap.tsx`)
  - every page: its source file, route, metadata and body
  - the layout around every page
  - the stylesheets that a page has, or every page
  - the site's facts — title, urls, policy — sit beside it in `src/site.ts`
- an island is a part of a page that a reader's browser does something with. The page
  says which function runs there, and when. The function's file, with all that it
  imports, is a script that the browser downloads at that moment
  - a UI framework is just the extreme example of a heavyweight library
    that a page can carry
  - a page without an island has no JavaScript
- all-TSX is the base; prose is opt-in
  - pure CommonMark `.md` files, imported like typed modules
  - markdown is the only prose format built; the model allows others
- `build` compiles the program to `out/site/` — complete HTML per page,
  the compiled scripts and stylesheets, `public/` verbatim; `dev` is the same compiler in
  watch mode
- assets have a pipeline: declared, checked, emitted
  - three origins: pulled from an externally managed store, committed in
    the repo, or produced by the build
  - stylesheets and their `url()` refs are compiled, hashed and
    checked; `public/` holds files served verbatim, and importing one gives its
    address
  - images and fonts that code or markdown refers to are published. The site says so itself for
    any other kind of file, with `publishAsIs()`
  - the aim ([Vision](./vision/vision.md)): no declared asset lists — the build publishes
    whatever content references, and a dead reference fails the build

An example: a site with nested sections. Each directory owns a table of
its pages; parent tables include child tables, and the root sitemap
includes them all — one value, many files:

```
src/
  sitemap.tsx          the root value
  about/index.tsx
  guide/
    pages.tsx          the guide section's table; includes advanced/'s pages
    index.tsx  setup/  deploy/
    advanced/
      pages.tsx        same shape, one level down
      tuning/  scaling/
```

Hardkopy itself is a few top-level directories. Your consumer-project's code and
its build import from all but one of them — they are the interface; only Hardkopy
imports the last, `internal/`:

- `declaration/` — types your sitemap satisfies, and functions that make
  such values; their doc comments are the reference
- `build-library/` — what your components import while pages prerender
  (the md-vocabulary factory `markdown()`, `Island`, `FunctionRenderedIsland`, `PageScript`,
  `routeTo`)
- `tooling/` — what your scripts and vite.config call (`build`, `dev`,
  `preview`, `prepare`, the markdown plugin)
- `browser/` — what your islands' functions import (`browserFunction`,
  `hydrateWithReact`), and the starter that calls them
- `internal/` — everything else; a consumer-project cannot import it, because
  Hardkopy's `/package.json` exports only the others

## The tools

What the shims lean on. The versions of eslint and @vitejs/plugin-react are in
`hardkopy/package.json`, and the others are in the `package.json` at the top of
the repo:

- node — runs a consumer-project's scripts directly via native TS
  type-stripping; ESM only, no CommonJS anywhere
- npm — installs Hardkopy from its git repo, and compiles it to JavaScript
  with tsc as it does ([Site anatomy](./site-anatomy/site-anatomy.md))
- TypeScript / tsc — the checker; an import of a file that isn't code typechecks
  via a generated companion file (sidecars: a `.d.md.ts` for every
  `.md`), resolved through `rootDirs` + `allowArbitraryExtensions`
- Vite — the dev server, the in-process module host, and (via Rolldown)
  the bundler that compiles a site's scripts and stylesheets
- @vitejs/plugin-react — the TSX transform; other frameworks' compiler
  plugins scope in per directory beside it
- React — executes TSX into HTML at prerender (i.e. build-time). Nothing
  requires it in the browser: only an island whose function uses React downloads
  it, and Hardkopy's `hydrateWithReact` is a helper for that
- eslint — enforces the import rules that nothing else does, such as the
  `..` ban
- remark / rehype — parse CommonMark for the markdown machinery
- parse5 and the hast utilities — read each page that React renders into a tree
  of its HTML, and write the page from that tree
- unified — runs a rehype plugin that a site lists as a transform
- per-island frameworks are the consumer-project's own dependencies (the island
  test fixtures exercise React and Preact)

## The design

- [Goal](./goal/goal.md) — what Hardkopy is for and the DX it must deliver;
  start here
- [Website lifecycle](./website-lifecycle/website-lifecycle.md) — the chain from a site's
  source to a website, which part of it Hardkopy does, the kind of website it
  builds, and a site in a folder of its domain; read it before the build's own
  lifecycle
- [Model](./model/model.md) — the conceptual model: regions, terminology, the
  declarations, islands
- [Build lifecycle](./lifecycle/lifecycle.md) — the build's phases, workflows, the
  failure contract
- [Output format](./output-format/output-format.md) — what the build output is, and
  why
- [Site anatomy](./site-anatomy/site-anatomy.md) — what a consumer-project looks like:
  root, bootstrap, pages, islands
- [Transforms and checks](./transform/transform.md) — how a site changes every
  page, such as with colours for its code, and adds checks of its own
- [Rules](./rules/rules.md) — the mechanical rules, each with its because
- [Decisions](./decisions/decisions.md) — why the contested calls went the way they
  did; read before changing a name or a mechanism
- [Vision](./vision/vision.md) — aspirations that inform design without
  driving it
- [Alternatives](./alternatives/alternatives.md) — what was tried instead (Astro,
  Next.js, the genre) and why it failed the fit

## Rough edges

[Limitations](../intro/limitations.md) has the limits that somebody who uses Hardkopy
runs into. The ones here are the price of shims over bespoke machinery, named rather
than hidden:

- an address that's typed as text in browser code, or in an island's props, isn't
  checked. One that comes from an import or from `routeTo` is always right
- prose sits outside the typed program by design; typing resumes at the
  import boundary, and md refs (images, page links) are checked by the
  filesystem and the build rather than by tsc
- the bootstrap ring's references are strings — corralled and fatal at
  first load, never eliminated
- ecosystem support is inherited, not permanent: every mechanism rides a
  named substrate feature (TS rootDirs, Vite's module loading, node
  type-stripping), and keeping broad IDE / linter / bundler
  compatibility means moving — or shrinking — as the ecosystem evolves
- "little Hardkopy to learn" means the ecosystem is the curriculum: what
  you're really using is tsc, Vite, node and npm, with no wrapper to
  shield you and no single guide to them; without existing
  JavaScript-ecosystem scars, the learning curve is the whole
  ecosystem's
- `npm test` observes everything, the dev server's file watcher included,
  from inside a linux container ([testing.md](https://github.com/shorn/hardkopy/blob/main/hardkopy/doc/code/testing.md)); the
  watcher a windows developer actually authors against is exercised only by
  choosing `npm run test:host`

Documentation is written per the
[writing rules](https://github.com/shorn/hardkopy/blob/main/doc/ai/skill/doc-writing-style/skill.md).
