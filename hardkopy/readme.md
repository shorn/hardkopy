# Hardkopy source

This is the map of the source. [../readme.md](../readme.md) says what Hardkopy
is.

How to work on HK: [doc/code/readme.md](./doc/code/readme.md).

## Regions

A consumer-project is a project that depends on Hardkopy, and a site is what it
builds ([model.md](/website/doc/src/page/design/model/model.md)).

A consumer-project imports from every directory here but `internal/` — they are the
interface. How what crosses is shaped — options,
policies, presets — is
[doc/code/interface-design-guide.md](./doc/code/interface-design-guide.md).

- `declaration/` — the types a consumer-project writes values of, and the functions
  that make such values
  - `sitemap.ts` — `Sitemap` (the root declaration), `Page`, `Layout`,
    `PageAssets`, `Redirect`, `NotFoundPage`, `AnyPage`, and `Transform` and `Check`,
    the functions that a site runs on every page
  - `transform.tsx` — `eachLink`, `eachElement`, `within`, `rehypePlugin` and
    `openInNewTab`, which make transforms and checks
  - `routes-from-files.ts` — `withRoutesFromFiles(pages, pageRoot)`, for a site that
    works its routes out from where its files are. Hardkopy never calls it
  - `feed.ts` — `Feed` and `FeedEntry`: a published feed and the rows its
    Atom document is derived from
  - `stylesheet.ts` — `Stylesheet`, which is what an import of a `.css` file gives a page
    to list
  - `imported-file.ts` — `ImportedFile`, which is what an import of a file gives if Hardkopy
    doesn't know its kind
- `build-library/` — what a consumer-project's components import and call while
  pages prerender
  - `markdown.ts` — `markdown(vocabulary)` returns the consumer-project's `md` tag
    and the `compileMd` the `.md` importer uses
  - `island.tsx` — `Island`: a part of a page that the browser does something with, and
    which function does it, when
  - `function-rendered-island.tsx` — `FunctionRenderedIsland`: an island whose HTML a function
    makes in the build, such as one that a framework hydrates
  - `render-with-react.ts` — `renderWithReact`, which is that function for a React component
  - `route.ts` — `routeTo(src)`: the typed page link — import the target
    page's identity, get its URL
  - `publish-as-is.ts` — `publishAsIs(file)`: publish an imported file of a kind that
    Hardkopy doesn't know, and get its URL
  - `page-script.tsx` — `PageScript`, which puts the script on the page that starts its
    islands
- `tooling/` — what a consumer-project's scripts and its vite.config call
  - `build.ts` — `build(options)`, with `BuildOptions`
  - `dev.ts` — `dev(options)`, with `DevOptions`
  - `prepare.ts` — `prepare(options)`: stage cached assets, write sidecars
  - `preview.ts` — `preview(options)`, with `PreviewOptions`: serve a built site
    locally from its files, with Vite's own preview server
  - `markdown-plugin.ts` — `markdownPlugin({ vocabulary })` for vite.config
- `browser/` — what runs in a reader's browser. A page imports from it as well, to say what
  the browser does
  - `browser-function.ts` — `browserFunction(import.meta, …)`, which records the file that a
    function is in, so that the build can publish it
  - `island-starter.ts` — `islandStarter`, the script that starts islands
  - `create-island-starter.ts` — `createIslandStarter(import.meta, events)`, for a site that
    wants an event of its own
  - `react.ts` — `hydrateWithReact` and `replaceWithReact`, for a component as an island
- `internal/` — everything else, in a folder for each part of the work
  ([internal/readme.md](./internal/readme.md)). A consumer-project cannot import it, because the `package.json` at
  the top of the repo exports only the others

`test/` sits beside the regions and is not one: nothing imports it, it may
reach into `internal/`, and the sites it compiles are under `test/fixture/`.
Why its three families are the three is
[doc/code/testing.md](./doc/code/testing.md).

There are no separate API docs: every interface file's types and doc comments
state field meanings, defaults and cardinality, and go-to-definition is how you
read them.

A consumer-project's own anatomy — how it installs Hardkopy, its bootstrap files,
its `src/` layout, how an article and its islands are written — is
[site-anatomy.md](/website/doc/src/page/design/site-anatomy/site-anatomy.md).
