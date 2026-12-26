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

- `declaration/` — the types a consumer-project writes values of, and their
  constructors
  - `sitemap.ts` — `Sitemap` (the root declaration), `Page`, `Shell`,
    `PackAssets`, `Redirect`, `NotFoundPage`
  - `feed.ts` — `Feed` and `FeedEntry`: a published feed and the rows its
    Atom document is derived from
  - `pack.ts` — `Pack` and `pack(import.meta, islands)`, which records a pack
    module's own identity so the build can find it without path strings
- `build-library/` — what a consumer-project's components import and call while
  pages prerender
  - `markdown.ts` — `markdown(vocabulary)` returns the consumer-project's `md` tag
    and the `compileMd` the `.md` importer uses
  - `island.tsx` — `Island` and `reactIsland`: the build-time island emitters
  - `highlight.ts` — `useHighlight`, for a code-block component
  - `route.ts` — `routeTo(src)`: the typed page link — import the target
    page's identity, get its URL
- `tooling/` — what a consumer-project's scripts and its vite.config call
  - `build.ts` — `build(options)`, with `BuildOptions` and `HighlightPolicy`
  - `dev.ts` — `dev(options)`, with `DevOptions`
  - `prepare.ts` — `prepare(options)`: stage cached assets, write sidecars
  - `preview.ts` — serve a built site locally from its files, compressing by
    a policy; `PreviewOptions` and the `CompressionPolicy` presets
  - `markdown-plugin.ts` — `markdownPlugin({ vocabulary })` for vite.config
- `browser/` — the sliver that ships
  - `activate.ts` — `activate` plus the `Activate` and `Islands` types; the
    build emits references to it for every pack that declares islands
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

- loading and phases — `address` (a site's prefix: the folder of its domain that
  it's published in), `host` (the in-process Vite loader), `entries` (packs as
  the build addresses them, and their synthesized browser entries), `routes`
  (every page's resolved route, the file → route mapping links resolve
  through, and the render slot that carries it), `bundle`, `prerender`,
  `compose`, `stage`
- checks the ecosystem does not do — `css-refs` (a dangling `url()` is fatal,
  not a warning), `islands-check` (every emitted container is covered by a
  lineage pack, and no name is declared twice), `build-only-check` (no island
  leads to code that only works in a build), `link-audit` (every
  emitted `<a href>` resolves in the artifact; fragments land on ids; ids are
  unique; no typed URL lacks the site's prefix; no page has the address of a
  project file that the site doesn't have), `html` (finds the links and ids in a
  finished page)
- content — `md-ast`, `md-transform`, `heading-id` (the ids of markdown
  headings), `island-id` (keeps the ids apart that React makes up in the islands
  of a page), `image-kind` (the kinds of picture that Hardkopy publishes),
  `image-modules` (image refs as typed modules, collected for compose), and
  `sidecar` (a type for each content file)
- local servers — `dev-server`, `static-server`

## What a build does

`build()` loads the site's sitemap module through the host, then: bundles every
pack the sitemap declares into `out/bundle/`; prerenders every page through the
site's shell, resolving each page's packs to their hashed assets; composes the
bundles, the pages and `public/` into `out/site/`. `dev()` is the same
compiler in watch mode, rendering per request. `prepare()` runs before either.

A consumer-project's own anatomy — how it installs Hardkopy, its bootstrap files,
its `src/` layout, how an article and its islands are written — is
[site-anatomy.md](/website/doc/src/page/design/site-anatomy/site-anatomy.md).
