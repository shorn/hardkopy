# Model

The conceptual model: the regions, the terminology, the declarations, and
islands. Serves the goals in [Goal](../goal/goal.md).

## The frame

The [design overview](../design.md) states what Hardkopy is and who it serves; these are the
premises the model builds on:

- Hardkopy is a compiler toolchain: a consumer-project is a typed program that
  describes a site; `build` compiles it to a static artifact; `dev` is watch
  mode; the browser piece is a runtime that ships as a consequence of
  declarations
- each mechanism is the smallest shim that makes an existing tool cover a
  website concern, extending the typed-program feel to content that isn't
  TypeScript (sidecars, an import that gives a file's address)
- a shim names the substrate feature it rides (TS rootDirs, Vite's module
  loading, node type-stripping) so it can move — or die — when the
  substrate evolves; soft spots are accepted where closing them would
  take bespoke machinery
- one naming axis, everywhere: build-time-in-node vs runtime-in-browser
  - no user-surface name says client or server — the artifact needs no
    server; internals honestly name the local server that dev
    runs
  - the unmarked noun names the shipped thing (an island, a page, a stylesheet);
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

The interface is a few regions plus a fence:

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
  visitor's browser, and nowhere else? A page also imports from here, to say what the
  browser does
- `hardkopy/anywhere/` — what gives the same answer in the build and in the browser.
  Test: does code that runs in both, such as a React component that hydrates, call it?
- `hardkopy/internal/` — everything else. A consumer-project cannot import
  it, because Hardkopy's `/package.json` exports only the others; internal
  files are named for the phase or mechanism they implement and are judged by
  an implementer's standard

What each file is for is in
[hardkopy/readme.md](https://github.com/shorn/hardkopy/blob/main/hardkopy/readme.md).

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
  the stylesheets of every page; default export of `src/sitemap.tsx` (v1: route-manifest +
  RenderDeclarations + render.ts)
- **page** (`Page<Metadata>`) — one route: identity (`src`, the module's own
  `import.meta`, which says what file the page is) + route + metadata + body +
  optional stylesheets (v1: PageEntry / ArticleEntry)
- **prefix** — the folder of its domain that a site is published in, such as
  `/hardkopy` for `https://shorn.github.io/hardkopy`. A page's URL is the prefix
  and then the page's route. A site at the root of its domain has no prefix
  ([Website lifecycle](../website-lifecycle/website-lifecycle.md))
- **metadata** (`Metadata`) — the per-page data the consumer-project owns:
  opaque to Hardkopy, handed to the layout untouched; drives head, nav, article
  furniture (v1: meta)
- **layout** (`Layout<Metadata>`) — the consumer-project's function that writes the
  HTML around every page's body; receives metadata and the addresses of the page's stylesheets
  (v1: wrapPage / WrapPage)
- **island** (`Island`) — a part of a page that a reader's browser does something with:
  ordinary HTML, a function that the browser calls with it, and the event that it waits
  for. It's the only way a page runs JavaScript (v1: kept)
- **function-rendered island** (`FunctionRenderedIsland`) — an island whose HTML is made by a
  function when the site is built, `renderInBuild`, and not written between the tags
- **browser function** (`browserFunction()`) — a function that only runs in a browser.
  `import.meta` says which file it's in, so that Hardkopy can publish that file
  (v1: IslandActivate)
- **starter** (`islandStarter`) — the script that starts a page's islands. It waits for
  each island's event, downloads the file of its function, and calls that. A page gets
  it from a `<PageScript>`. A site can make one with events of its own, with
  `createIslandStarter()` (v1: activateIslands)
- **hydrate** — to have a framework take over HTML that the build made with it. The HTML
  stays, and starts to respond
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
  are imported by a page or a stylesheet, or sit in `public/`; generated assets (produced by the
  build from committed sources) are future — the growth path in
  [Goal](../goal/goal.md). `PageAssets` has the addresses
  of the stylesheets that a page loads
- singular vs plural, deliberately distinct: `asset-root/` (singular) is the
  source-side tree references resolve against; `assets/` (plural, inside
  `out/site/` and `out/compiled/`) is Vite's published-output dir — an
  ecosystem convention, kept rather than fought
- `src/site.ts` holds the site's facts; `out/site/` is the artifact
- "chrome" is what the layout draws around a page: nav, header, footer
- a browser function's name says what it does to the island: `setUpSearch`,
  `hydrateCounter`. The page reads as a sentence then: run `setUpSearch` in the browser
- "module" always means an ES module: one source file with import/export
  semantics and its own identity (`import.meta.url`) — a file, never a
  dependency, a package, or a loose architectural unit
- "import graph": a module plus everything it transitively imports — code
  and stylesheets alike; the script of an island is the import graph of its function's
  file, and nothing else

## The declarations

- `Sitemap<Metadata>` — the fixed root shape; single-question fields,
  cardinality visible in the types:
  - `pages: readonly Page<Metadata>[]` — every route, home included; the site
    IS this list; nav and index derive from it in the consumer-project's code
  - `layout: Layout<Metadata>` —
    `(body, metadata, assets: PageAssets) => ReactNode`; the consumer-project
    owns the whole document, Hardkopy passes the addresses of its stylesheets in
  - `stylesheets?` — the ones that every page has, as imports of the `.css` files
  - `redirects?` — retired URLs, target-checked; `notFound?` — the unknown-route page, emitted as 404.html
  - `siteUrls?` — every address that the site is published at; `externalUrls?` —
    the addresses that it uses and this project doesn't build
  - `transforms?` and `checks?` — functions that run on every page, in the order that
    they're listed; absent = none
- `Page<Metadata>` — `src: ImportMeta`, `route`, `metadata`, `body: FC`,
  `stylesheets?`, which come after the site's
- declarations are data: object literals, and what functions in `declaration/` such as
  `withRoutesFromFiles()` return. Functions that a page calls while
  it renders are in `build-library/`, and logic lives in components and tooling
- `src/site.ts` (constants) imports only what node itself
  can load, because node runs the build and dev scripts directly and they
  import it ([Rules](../rules/rules.md)). Its values are typed structurally
  where the scripts pass them to verbs.

## Islands

```tsx
<Island startedBy={islandStarter} on={visible} runInBrowser={copyOnClick}>
  <code>npm install acme</code> <button type="button">Copy</button>
</Island>
<PageScript src={islandStarter} />
```

```ts
export const copyOnClick = browserFunction(import.meta, (island) => { … });
```

- The page says all of it in one place: which function runs, when, and with what. Its
  imports lead to the code, and tsc checks the event and the props.
- What's inside the island is on the page for everybody, also without JavaScript.
- `on` is an event that the starter has: `pageScriptStart` is when the page's script runs, and
  `visible` is when the island comes on the screen. The function's file is only
  downloaded then.
- On the finished page, the island has the name of its starter, and the address and the name
  of its function. The starter looks for the islands that have its own name, waits for each
  one's event, downloads the function's file from that address, and calls the function by
  its name.
- `props` are written into the page as JSON when the site is built, and the browser reads them
  from there. So a browser function can only ask for what JSON can hold, and tsc refuses one
  that asks for a `Date` or a function. The mistake is in the function, because no page could
  give it one.
- A site that wants to send something else turns it into text, and back in the function.
  [JavaScript in the browser](../../intro/javascript.md) has an example.
- `browserFunction` takes any function that gets the island's element and its props, so it
  works with any framework, or none.
- Browser code can import a stylesheet of its own. It arrives with the script, before the
  function runs, so it's for what only the script puts on the page. A stylesheet for the
  island's HTML has to be listed by the page, or the page shows without it at first.
- Browser code can import a page and call `routeTo`, and gets the page's address. Nothing
  else of the page is sent.

### A function-rendered island

What's between the tags of an `<Island>` is rendered along with the rest of the page. In the
other kind of island, a function makes the HTML:

```tsx
<FunctionRenderedIsland
  startedBy={islandStarter}
  on={visible}
  props={{ start: 5 }}
  renderInBuild={renderWithReact(Counter)}
  runInBrowser={hydrateCounter}
/>
```

```ts
export const hydrateCounter = browserFunction(import.meta, hydrateWithReact(Counter));
```

- `renderInBuild` runs when the site is built, and returns the HTML as text. `runInBrowser`
  runs in the reader's browser. Both get the same props, as JSON leaves them.
- The HTML goes on the page exactly as the function made it, and a transform can't change it.
- It's for a framework that takes over its own HTML in the browser, and for anything else that
  makes HTML with a function, such as a library that draws a chart in the build.
- `renderWithReact` and `hydrateWithReact` are such a pair for React, and nothing in the island
  is about React. For another framework, a site writes the two functions itself
  ([Site anatomy](../site-anatomy/site-anatomy.md) has an example).
- tsc refuses two functions that take different props. It can't tell whether they use the same
  component. If they don't, React says so in the browser's console, and renders it again.
- `hydrateWithReact` needs HTML that `renderInBuild` made, and its type says so, with
  `FunctionRenderedElement`. So tsc refuses it in an `<Island>`, and also if a function of the
  site's own calls it there.
- `replaceWithReact` needs nothing from the build. It throws the HTML in the island away, and
  renders the component there, so it works in both kinds.

### An event of the site's own

A site that wants an island to wait for something else makes a starter of its own:

```ts
import { createIslandStarter, islandEvents } from 'hardkopy/browser/create-island-starter';

/** The reader clicked in the island. */
export const clicked = 'clicked';

export const siteStarter = createIslandStarter(import.meta, {
  ...islandEvents,
  [clicked]: (island, start) => island.addEventListener('click', start, { once: true }),
});
```

- An island then has `startedBy={siteStarter} on={clicked}`, and the page has a
  `<PageScript src={siteStarter} />`. tsc refuses `clicked` with a starter that doesn't have
  it.
- An event is a const, so that somebody who reads the page can click on it and find out what
  it means. `on="clicked"` is as safe, but editors can't follow it.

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
