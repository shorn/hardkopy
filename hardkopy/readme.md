# Hardkopy source

This is the map of the source. [../readme.md](../readme.md) says what Hardkopy
is.

How to work on HK: [doc/code/readme.md](./doc/code/readme.md).

## Regions

A consumer-project is a project that depends on Hardkopy, and a site is what it
builds ([model.md](/website/doc/src/page/design/model/model.md)).

Five directories. A consumer-project imports from four of them — they are the
interface; only Hardkopy imports the fifth. How what crosses is shaped — options,
policies, presets — is
[doc/code/interface-design-guide.md](./doc/code/interface-design-guide.md).

- `declaration/` — the types a consumer-project writes values of, and the functions
  that make such values
  - `sitemap.ts` — `Sitemap` (the root declaration), `Page`, `Layout`,
    `BundleAssets`, `Redirect`, `NotFoundPage`, `AnyPage`, and `Transform` and `Check`,
    the functions that a site runs on every page
  - `transform.tsx` — `eachLink`, `eachElement`, `within`, `rehypePlugin` and
    `openInNewTab`, which make transforms and checks
  - `routes-from-files.ts` — `withRoutesFromFiles(pages, pageRoot)`, for a site that
    works its routes out from where its files are. Hardkopy never calls it
  - `feed.ts` — `Feed` and `FeedEntry`: a published feed and the rows its
    Atom document is derived from
  - `bundle.ts` — `Bundle` and `bundle(import.meta, islands)`, which records a bundle
    module's own identity so the build can find it without path strings
- `build-library/` — what a consumer-project's components import and call while
  pages prerender
  - `markdown.ts` — `markdown(vocabulary)` returns the consumer-project's `md` tag
    and the `compileMd` the `.md` importer uses
  - `island.tsx` — `Island` and `reactIsland`: the build-time island emitters
  - `route.ts` — `routeTo(src)`: the typed page link — import the target
    page's identity, get its URL
- `tooling/` — what a consumer-project's scripts and its vite.config call
  - `build.ts` — `build(options)`, with `BuildOptions`
  - `dev.ts` — `dev(options)`, with `DevOptions`
  - `prepare.ts` — `prepare(options)`: stage cached assets, write sidecars
  - `preview.ts` — `preview(options)`, with `PreviewOptions`: serve a built site
    locally from its files, with Vite's own preview server
  - `markdown-plugin.ts` — `markdownPlugin({ vocabulary })` for vite.config
- `browser/` — the sliver that ships
  - `activate.ts` — `activate` plus the `Activate` and `Islands` types; the
    build emits references to it for every bundle that declares islands
  - `react.ts` — `reactActivate`, the React activation adapter
- `internal/` — everything else, named for the phase or mechanism it
  implements. A consumer-project cannot import it, because the `package.json` at
  the top of the repo exports only the other four

`test/` sits beside the regions and is not one: nothing imports it, it may
reach into `internal/`, and the sites it compiles are under `test/fixture/`.
Why its three families are the three is
[doc/code/testing.md](./doc/code/testing.md).

There are no separate API docs: every interface file's types and doc comments
state field meanings, defaults and cardinality, and go-to-definition is how you
read them.

## Internals

Named for the phase they implement:

- the model — `model` (its types: everything that a site publishes, at what address
  and as what file, known before any page is rendered), `site` (makes it), `routes`
  (the pages, redirects and not-found page that a site declares), `document`
  (sitemap.xml, robots.txt, the feeds and the redirects' pages), `clash` (two things
  can't be in one place)
- addresses — `address` (the paths inside a site, and the prefix: the folder of its
  domain that it's published in), `look-up` (what is at an address, for everything
  that asks), `source-link` (which page a link to a file means), `nearest` (the "did
  you mean" in an error)
- loading and phases — `check-types` (runs the site's own tsc), `build-site` (every
  phase of a build after that), `host` (the in-process Vite loader), `entries` (bundles as
  the build addresses them, and their synthesized browser entries), `compile-bundles`,
  `prerender`, `render-slot` (carries the site to whatever a page calls while it
  renders), `page-tree` (a page as a tree of its HTML, which its text is written
  from), `transform` (runs the site's own transforms and checks on a page, and turns an
  element into TSX and back for them), `write-site` (the only thing that writes
  `out/site/`), `account` (what the build prints), `stage`
- checks the ecosystem does not do — `check` (the list of them, and one error for
  everything that they find), `check-address` (every address on a page leads
  somewhere), `check-feed` (so does every link in a feed), `check-stylesheet` (so does
  every address in a stylesheet), `check-id` (a link's fragment is an id on the page,
  and no page has an id twice), `check-island` (every emitted container is covered by a
  bundle that its page loads, and no name is declared twice)
- where a mistake is — `written` (what TSX and markdown make, with the file and line),
  `jsx` (the JSX runtime that notes it), `source-files` (which files a page is made
  from), `source-place` (looks up where something wrong comes from), `explained` (an
  error that says where it was)
- content — `md-ast`, `md-transform`, `image-modules` (image refs as typed
  modules, filling the per-run collection that the model takes them from),
  `content-type` (what each kind of file is sent as, and which kinds are images),
  and `sidecar` (the kind table and the one generator over it)
- the dev server — `dev-server`

## What a build does

`build()` in [tooling/build.ts](./tooling/build.ts) has the site's own tsc check it. Every
step after that is in [internal/build-site.ts](./internal/build-site.ts), in order. Its types are in [internal/model.ts](./internal/model.ts). `dev()` is the
same compiler in watch mode: each time that it's asked for a page, it makes the
model and renders that page. `prepare()` runs before either.

A consumer-project's own anatomy — how it installs Hardkopy, its bootstrap files,
its `src/` layout, how an article and its islands are written — is
[site-anatomy.md](/website/doc/src/page/design/site-anatomy/site-anatomy.md).
