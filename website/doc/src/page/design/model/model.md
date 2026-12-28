# Model

The conceptual model: the regions, the terminology, the declarations, and
bundles. Serves the goals in [Goal](../goal/goal.md).

## The frame

The [design overview](../design.md) states what Hardkopy is and who it serves; these are the
premises the model builds on:

- Hardkopy is a compiler toolchain: a consumer-project is a typed program that
  describes a site; `build` compiles it to a static artifact; `dev` is watch
  mode; the browser piece is a runtime that ships as a consequence of
  declarations
- each mechanism is the smallest shim that makes an existing tool cover a
  website concern, extending the typed-program feel to content that isn't
  TypeScript (sidecars, typed bundle imports)
- a shim names the substrate feature it rides (TS rootDirs, Vite's module
  loading, node type-stripping) so it can move — or die — when the
  substrate evolves; soft spots are accepted where closing them would
  take bespoke machinery
- one naming axis, everywhere: build-time-in-node vs runtime-in-browser
  - no user-surface name says client or server — the artifact needs no
    server; internals honestly name the local servers that dev and preview
    run
  - the unmarked noun names the shipped thing (an island, a page, a bundle);
    build-time helpers carry the qualifier when both sides exist
- one name per concept; a concept that needs two names is two concepts
  - a name may be a hyphenated compound (build-library); clarity decides
    when — the usual trigger is collision, the ecosystem using the same
    word with a different meaning: the ecosystem keeps the bare word,
    Hardkopy takes the compound
  - the hyphen form is used everywhere prose and paths allow; identifiers
    render it in camel case
- two authoring postures, never reified into structure: building the site
  (typed TSX) and writing prose (pure CommonMark, machinery never beside it)

## Regions and membership tests

The interface is four regions plus a fence; the tree shows them:

- `hardkopy/declaration/` — types a consumer-project writes values of, and the
  functions that make such values. Test: does one of its declaration files write a
  value satisfying a type defined here, or call this to make one? (unless the type describes shipped code —
  then it lives beside that code in `browser/`; types are erased)
- `hardkopy/build-library/` — the build-time library. Test: does a
  consumer-project's code import it and call it while pages prerender?
- `hardkopy/tooling/` — the workflow surface. Test: do a consumer-project's
  scripts or its vite.config call it to run or configure the lifecycle?
  Options types live beside their verb
- `hardkopy/browser/` — the page runtime. Test: does the code execute in a
  visitor's browser? The build emits references to `activate` for every
  bundle declaring islands; a consumer-project imports this region only inside
  bundles
- `hardkopy/internal/` — everything else. A consumer-project cannot import
  it, because Hardkopy's `/package.json` exports only the other four; internal
  files are named for the phase or mechanism they implement and are judged by
  an implementer's standard

```
hardkopy/
  readme.md  doc/
  declaration/   sitemap.ts (Sitemap, Page, Layout, BundleAssets, Redirect, NotFoundPage, AnyPage,
                 Transform, Check)
                 transform.tsx (Link, eachLink(), eachElement(), within(), rehypePlugin(),
                 openInNewTab())
                 routes-from-files.ts (PageFile, withRoutesFromFiles())
                 feed.ts (Feed, FeedEntry)
                 bundle.ts (Bundle, bundle())
  build-library/ markdown.ts (MdVocabulary, markdown())
                 island.tsx (Island, reactIsland)
                 route.ts (routeTo)
  tooling/       build.ts (build, BuildOptions)
                 dev.ts  preview.ts  prepare.ts  markdown-plugin.ts
  browser/       activate.ts (Activate, Islands, activate)
                 react.ts (reactActivate)
  internal/      model, site, routes, document, clash, address, look-up, source-link,
                 nearest, host, entries, compile-bundles, prerender, render-slot,
                 page-tree, transform, write-site, account, check, check-address, check-feed,
                 check-stylesheet, check-id, check-island, md-ast, md-transform,
                 image-modules, content-type, sidecar, stage, dev-server, static-server
```

## Terminology

Each entry closes with the v1 names it replaces:

- **consumer-project** — a project that depends on the Hardkopy package: it has
  the `package.json`, installs and imports Hardkopy, and runs the build. It is
  always written in full, because "the project" is often Hardkopy itself
- **site** — what a consumer-project builds: its pages, their routes, and the
  layout around them. A consumer-project is not called a site, because it has
  things that a site doesn't: scripts, dependencies and a folder on somebody's
  machine
- **declaration** — a value satisfying a Hardkopy type, handed over at the
  boundary: passed to a verb, or default-exported from the module the
  bootstrap names (v1: manifest / registry / config / contract /
  declarations)
- **sitemap** (`Sitemap`) — the root declaration: every page, the layout,
  the site bundle; default export of `src/sitemap.tsx` (v1: route-manifest +
  RenderDeclarations + render.ts)
- **page** (`Page<Metadata>`) — one route: identity (`src`, the module's own
  `import.meta`, which says what file the page is) + route + metadata + body +
  optional bundle (v1: PageEntry / ArticleEntry)
- **prefix** — the folder of its domain that a site is published in, such as
  `/hardkopy` for `https://shorn.github.io/hardkopy`. A page's URL is the prefix
  and then the page's route. A site at the root of its domain has no prefix
  ([Website lifecycle](../website-lifecycle/website-lifecycle.md))
- **metadata** (`Metadata`) — the per-page data the consumer-project owns:
  opaque to Hardkopy, handed to the layout untouched; drives head, nav, article
  furniture (v1: meta)
- **layout** (`Layout<Metadata>`) — the consumer-project's function that writes the
  HTML around every page's body; receives metadata and bundle assets
  (v1: wrapPage / WrapPage)
- **level** — a scope that may declare one bundle; exactly two exist: the
  site, a page (v1 jargon, now defined)
- **bundle** (`Bundle`) — the scripts and styles that a page loads, or every page
  if it's the site's: a module and its import graph, declared with `bundle()`
  (v1: client package / client-manifest.ts + browser.ts / clientEntry)
- **island** — an interactive fragment: a prerendered container in the
  page's HTML plus the activation called on it in the browser; the only
  way a page runs JavaScript (v1: kept)
- **islands** (`Islands`) — a bundle's island table: name → Activate map;
  may be empty (a css-only bundle) (v1: islandManifest / IslandRegistry)
- **activate** (`Activate`) — an island's browser behavior:
  `(el, props) => void`; `activate()` finds each container and calls its
  activation; noun form: activation (v1: IslandActivate / activateIslands)
- **`Island`, `reactIsland`** — the build-time island helpers: container
  emitter; React markup helper (hydratable) (v1: Island / makeReactIsland)
- **md-vocabulary** (`MdVocabulary`) — the md construct map: which of the
  consumer-project's components render link, inline code, code block; its
  md-vocabulary.tsx calls `markdown()` to make its `md` and `compileMd`
  (v1: MdVocabulary kept; plugin option `runtime:` renamed)
- **transform** (`Transform`) — a function of the site's own that changes every
  page after it's rendered; colours for code are one
  ([Transforms and checks](../transform/transform.md)) (v1: shiki / ShikiPolicy, for
  colours only)
- **check** (`Check`) — a function of the site's own that looks at every finished
  page, and says what's wrong with it
- **options** — the arguments to a tooling verb: `BuildOptions`,
  `DevOptions`, typed beside their verb (v1: SiteConfig / DevConfig)
- **sidecar** — a generated companion: machine-written `.d.md.ts` /
  `.d.css.ts` mirroring a content file; an `.md` module default-exports an
  FC whose constructs render through the md-vocabulary (v1: "generated
  types")
- **bootstrap** — the pre-typed-world wiring: package.json, tsconfig,
  vite.config, eslint config, `script/` (unnamed in v1)
- **`out/`** — machine output: dirs named for what they hold —
  `asset-root/`, `sidecar/`, `compiled/`, `site/` (v1: build/{gen,client,dist})

- "render" leaves the user surface entirely; the phase is prerender
- "asset" means a file the site uses, named by origin: store assets are
  mirrored from the external store into `out/asset-root/`; committed assets
  ride bundle graphs or sit in `public/`; generated assets (produced by the
  build from committed sources) are future — the growth path in
  [Goal](../goal/goal.md). `BundleAssets` names the scripts and
  stylesheets of the bundles that a page loads
- singular vs plural, deliberately distinct: `asset-root/` (singular) is the
  source-side tree references resolve against; `assets/` (plural, inside
  `out/site/` and `out/compiled/`) is Vite's published-output dir — an
  ecosystem convention, kept rather than fought
- `src/site.ts` holds the site's facts; `out/site/` is the artifact; the site
  bundle is the one every page loads
- "chrome" is what the layout draws around a page: nav, header, footer
- suffixes: `*Island` = build-time emitter; `activate-*` / `*Activate` =
  browser behavior
- "module" always means an ES module: one source file with import/export
  semantics and its own identity (`import.meta.url`) — a file, never a
  dependency, a package, or a loose architectural unit
- "import graph": a module plus everything it transitively imports — code
  and stylesheets alike; a bundle ships its import graph and nothing else

## The declarations

- `Sitemap<Metadata>` — the fixed root shape; single-question fields,
  cardinality visible in the types:
  - `pages: readonly Page<Metadata>[]` — every route, home included; the site
    IS this list; nav and index derive from it in the consumer-project's code
  - `layout: Layout<Metadata>` —
    `(body, metadata, assets: BundleAssets) => ReactNode`; the consumer-project
    owns the whole document, Hardkopy passes resolved bundle assets in
  - `bundle?: Bundle` — the site bundle every page loads; absent = the chrome
    ships nothing
  - `redirects?` — retired URLs, target-checked; `notFound?` — the unknown-route page, emitted as 404.html
  - `siteUrls?` — every address that the site is published at; `externalUrls?` —
    the addresses that it uses and this project doesn't build
  - `transforms?` and `checks?` — functions that run on every page, in the order that
    they're listed; absent = none
- `Page<Metadata>` — `src: ImportMeta`, `route`, `metadata`, `body: FC`,
  `bundle?: Bundle`
- declarations are data: object literals, and what functions in `declaration/` such as
  `bundle()` and `withRoutesFromFiles()` return. Functions that a page calls while
  it renders are in `build-library/`, and logic lives in components and tooling
- `src/site.ts` (constants) imports only what node itself
  can load, because node runs the build and dev scripts directly and they
  import it ([Rules](../rules/rules.md)). Its values are typed structurally
  where the scripts pass them to verbs.

## Bundles

- a bundle is one module: it declares the islands of its level and imports the
  stylesheets; its import graph is exactly what ships
  - `export default bundle(import.meta, { Menu: activateMenu })` — the
    constructor records the module's own identity (`import.meta.url`, the
    platform's primitive) so the build can locate the file; no path strings
  - an empty islands table is legal: a css-only bundle ships its
    stylesheets, and no browser entry is emitted for it
- the sitemap references bundles by importing them: `bundle: gradleBundle` is a
  typed static import — a typo is a red squiggle, go-to-definition lands on
  the bundle module
- for each bundle with islands, the build synthesizes its browser entry (two
  lines: import the bundle, `activate(bundle.islands)`) — the crt0 pattern:
  startup is Hardkopy's, a consequence of the declaration, not a file in the
  consumer-project
- a page loads at most two bundles — the site's and its own, each optional;
  the cap is on declarations, not code: any module may be imported by any
  bundle, and the bundler splits shared modules into common chunks
- bundle reuse is code, never hierarchy: several rows may reference one
  bundle module, and a bundle may spread a shared islands table into its
  own — every composition visible in an import line
- an activation's imports ship in its bundle and nowhere else: a chart or
  date library used by one page ships to that page only; a UI framework is
  the extreme case of the same rule
- a framework is an activation adapter, not a contract: Hardkopy ships only
  `reactActivate` (React is already its dependency); others are the
  consumer-project's own adapters plus bundler plugin scoping in the bootstrap
  ([Site anatomy](../site-anatomy/site-anatomy.md))
- bundle modules load in node when the sitemap loads (their graphs must stay
  inert at import time: define, never run) and are compiled for the browser;
  one bundle per module

## Bootstrap

- the bootstrap is the small ring that runs before the typed program exists:
  package.json, tsconfig.json, vite.config.ts, eslint.config.js, `script/`;
  the test: must it run (or be read by a tool) before `src/` can load?
- `src/site.ts` is the ring's one resident inside `src/`: the node-run
  scripts read its policy on bare node; the asset-store location in
  `script/prepare.ts` is a bootstrap reference, fatal at the stage phase
  when the store is absent
- references here are the program's roots — module paths handed to tooling
  (`sitemap: 'src/sitemap.tsx'`, the plugin's `vocabulary:` specifier) —
  and each fails loudly at first load; inside the typed world, references
  are never strings
- the bootstrap is the one place ecosystem machinery surfaces raw: framework
  plugin scoping, tsconfig rootDirs, the imports map

## Go-to-definition is the reference

- there are no separate API docs: every interface file is a landing site
  whose types and doc comments state field meanings, defaults, cardinality
- `browser/activate.ts` opens with its contract sentence: the build emits
  references to this module for every bundle that declares islands; a
  consumer-project imports it only inside bundles and never calls `activate`
  itself
