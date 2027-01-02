# Decisions

Why the contested calls went the way they did. Read this before changing a
name or a mechanism: the locally obvious simplification is often one that was
already tried and rejected here.

One kind of entry only: an alternative that was considered and lost, which
leaves no code to attach its reasoning to. Anything with a thing to attach to
goes there instead — a constraint becomes a rule with its because in
[Rules](../rules/rules.md), an accepted limit becomes a rough edge in
the [design overview](../design.md), something deferred goes to [todo.md](https://github.com/shorn/hardkopy/blob/main/hardkopy/doc/todo.md)
with the condition that would reverse it. A record beside the thing it
constrains is edited by whoever changes that thing; a list kept here would age
on its own.

The design was chosen by generating five candidate models under distinct
lenses — **toolchain** (orthodox compiler carve), **packages** (the npm
lens), **sitemap** (one root declaration), **environments** (build-time vs
browser as the whole structure), **evolution** (conservative, change as
little as possible) — then attacking each with cold readers working the
acceptance walkthroughs and with a hostile reviewer. What shipped is a hybrid
of what survived. The lens names below refer to those five.

Settled by convergence, because every candidate reached them independently:
interface regions plus an internal/ fence; dissolving makeRender; a layout
function; a phase that compiles what ships and one that prerenders; the
cached-asset list as a declaration; a
highlighting policy type.

## The contested calls

- how a page says what runs in the browser — it imports the function, and
  `browserFunction(import.meta, …)` says which file that's in. The import is a typed
  reference, and `import.meta` is the platform's own way for a module to say what it is.
  Rejected:
  - a literal `() => import('./counter.ts')` whose text the build reads. Evaluating it
    gives a module and not a path, so the build would have to parse the page's source
  - `import.meta.resolve` and bare paths, which types can't check
  - a module for each page that lists its islands by name, a "bundle". That's how it was
    until the end of 2026. The name was typed in the page and in the bundle, nothing
    checked the island's data, and nobody could tell from the page what ran, or when
- when an island starts is on the island, as `on`, and `startedBy` names the script that
  makes it happen. It's a second thing to write, but without it nothing could say which
  events there are, and a site couldn't add its own
- an event is a const with a string in it, as in `on={visible}`, so that a reader who doesn't
  know the word can click on it. Rejected:
  - only the string, `on="visible"`. It's as safe, and still works, but neither IDEA nor
    TypeScript's own service could follow it from a TSX attribute at the end of 2026
  - a function, so that a click leads to the code that waits. All events would have the same
    type then, and tsc couldn't tell that a starter doesn't have one
- an island's props are JSON, and a site that needs more sends text that it makes itself. Rejected:
  - a format that also holds dates, for every island. The code that reads it would be larger than
    the rest of a small island
  - a way to tell Hardkopy how to turn a kind of value into text and back. A site can do that in
    two functions of its own, and then a reader of the site sees it
- there are two kinds of island. In an `<Island>`, the HTML is written between the tags, and in
  a `<FunctionRenderedIsland>` a function makes it. Rejected:
  - one kind, for which Hardkopy works out from the browser's function whether the HTML has to
    be hydrated. That's how it was at first. Nothing on the page said so, and it went wrong as
    soon as a site called `hydrateWithReact` in a function of its own
  - one component that takes either children or a function. Its type has two shapes, so tsc's
    messages are about the whole island, and not about the prop that's wrong
  - a component that's about hydration, such as `HydratedIsland`. Whether the browser hydrates
    the HTML is between the two functions, and there are other reasons to make HTML with one
- Hardkopy never puts a script on a page by itself, although it could work out which pages
  need the starter. A build that adds JavaScript that nobody wrote is a surprise. It
  refuses the page, and the message has the line to add
- `routeTo` only works in the build, and browser code gets an address as a prop. The address is
  something that the build knows and the browser needs, so it's data like any other. Rejected:
  - `routeTo` in the browser too. That was built, and taken out before anyone used it. Browser
    code would import the page, and Hardkopy had to put a file with only the address in its
    place. Nothing in the code said that the import gave something else
  - another version of `routeTo` for the browser under the same name, because nothing in the
    code would say which one runs
- a file in `public/` is named by its relative path in markdown. Rejected: an alias, such as
  `/public/kopi.svg`. Only Hardkopy would understand it, and GitHub reads a path like that
  from the top of the repo
- what an import means is up to the site. Hardkopy only decides it for its own files, which
  get the site's React (`internal/build/own-react.ts`). Rejected: Vite's `dedupe` for React. It
  was there for a site that links to a local Hardkopy folder, and it gave every package
  of every site the same React, so an island couldn't use another version
- the function that writes the HTML around every page — "layout", as most tools call
  it, over "shell", which it was until the end of 2026. That doesn't say what it
  does, and it's also the word for a command line
- the root declaration is called the sitemap, though `sitemap.xml` and a page that
  some sites have are called that too. It does what a `sitemap.xml` does: one file
  that lists everything on the site. A new word would have to be
  explained
- region names — declaration/ (not model/: abstract; not manifest/: freed
  word), build-library/, tooling/ (not command/: the markdown plugin is not
  a verb; not build/: four-way axis collision killed it in two attacks),
  browser/ (not runtime/: pages import from it too)
- build-library/ over library/ — the compound-word rule adopted: bare
  "library" means any dependency in the ecosystem, and the design wants
  that sense free for what a site's pages import; the ecosystem keeps the bare word,
  Hardkopy takes the compound. Bare build/ stays dead (the verb collision
  above); the compound reads as neither the verb nor an output dir.
  md-vocabulary.tsx was the precedent
- build-library/ is a region of its own — the first plan had three regions; this one
  (build-library/, called from program code during prerender) existed in v1 as
  real exports, and every carve that hid it produced membership-test
  contradictions. The cold readers guessed them all correctly from names
  alone; the lens earns it
- stage over fetch — "fetch" shadows the web global and implies network for
  a local store copy (two attacks); "stage" is v1's own word, kept with its
  object stated everywhere. The target was `src/asset/cached/` fed by a
  declared `cachedAssets` list until the image pipeline: store keys became
  site tree paths and stage became a whole-store mirror into `out/asset-root/`.
  Rejected with the list: "cache" as the concept name (the store is the
  concept — the word [Goal](../goal/goal.md) uses; the local mirror is only where it is
  reachable), per-entry `{ from, to }` destination mapping (a mapping layer
  nothing needs once keys are tree paths), and staged copies inside `src/`
  (materialised binaries in the source tree; scattered per-article dirs)
- a file in `src/` of a kind that Hardkopy doesn't know stops the build until the site passes its
  import to `publishAsIs()`. Rejected: publishing it anyway, because a `.vue` file whose plugin is
  missing would put source code on the site; publishing what a markdown link leads to, because
  whoever writes the prose can't be expected to know what that puts on the site; and a path in the
  place of the import (`publishAsIs('./plan.dwg')`), because an editor can't check or rename a
  path that's text
- image and font refs ride one plugin, not vite's asset handling — resolution and
  emission span two vite instances (the host that prerenders, and the build that
  compiles scripts and stylesheets), so one enforce-pre plugin claims their ids in both and a
  per-run collection carries source → URL into the model of the site. Rejected: `?url`
  import queries (a per-file sidecar cannot match a query-suffixed specifier);
  `{ from, to }` staging destinations and materialised copies inside `src/` (a
  mapping layer, and scattered per-article dirs — store keys are tree paths
  instead, mirrored to `out/asset-root/`); per-article symlinks/junctions to
  make md preview render the clean spelling (fails seamless-on-win/osx/
  linux). The md-preview trade: the literal `../out/asset-root/…` spelling
  renders in an IDE, the clean spellings do not, and all build identically
- the asset tree is `out/asset-root/` — "root" names its function: the base
  asset refs resolve against (store mirror today, processed output later).
  Rejected: bare `asset/` (one letter from vite's published `assets/`, a
  live confusion), `asset-store/` and `store/` (they lie the day generated
  assets join the tree), and renaming vite's `assetsDir` to unify the
  words (fights an ecosystem convention for cosmetics). The absolute ref
  spells the same tree path two ways — `/asset-root/…` in md,
  `#asset-root/…` in TSX — because `#` in a CommonMark destination is
  anchor syntax while `#`-subpath imports are the platform's own mechanism
  in code. `..` in an md ref stays allowed (ordinary markdown, and the one
  spelling an IDE preview renders for a non-committed image); `./` and
  `/asset-root/…` are the house style — convention, not enforcement
- out/ over build/ — the output dir sharing the verb's name was the
  cargo-target class of confusion; out/ dirs are named for what they hold
  (asset-root/, sidecar/, compiled/, site/), and phase names stay verbatim
  in diagnostics
- sitemap.tsx keeps a separate site.ts — the one-declaration purity of the
  sitemap candidate loses to the node-run scripts, which read site policy on
  bare node without loading a TSX graph
- island/ subdir kept in articles — environments' flattening put machinery
  beside prose, rubbing against the prose-posture commitment
- md-vocabulary over vocabulary — bare vocabulary.tsx failed cold guessing
  ("site copy?"), and bare "vocabulary" doubled as the doc set's word for
  its own term list (those sections are now headed Terminology); v1's
  compound was right, kept for concept, file and type
  (`MdVocabulary` — an earlier v2 rename to bare `Vocabulary` was
  reverted under the compound-word rule). The plugin option stays
  `vocabulary:` — inside `markdownPlugin({...})` the md context is airtight
- metadata, not "meta" and not "head". "meta" is HTML's abbreviation of the
  same word, and it read as a second thing beside `import.meta`, which every
  page module also uses. "head" (packages) narrowed the concept: the
  metadata also drives nav and article chrome.
- deploy stays deploy — "publish" (packages) collides with npm publish, and
  Hardkopy is an npm package
- emitted entries accepted — dissolving browser.ts means "what runs first"
  is a two-line module Hardkopy synthesizes; principled (derived from a
  declared value, crt0 pattern) but debugging shows a virtual module; the
  alternative (keeping per-level entry boilerplate) was judged worse
- Playwright as the test runner, not Vitest — they are not alternatives:
  Vitest is a runner, Playwright is a browser driver that ships one. The only
  fork is which runner, and the browser tests — the highest-value and the only
  flake-prone ones — settle it. The non-browser families use it without ever
  asking for a `page` ([testing.md](https://github.com/shorn/hardkopy/blob/main/hardkopy/doc/code/testing.md))
- the derived documents (sitemap.xml, Atom feeds) are the build's own machinery, not
  scripts in the consumer-project — the node-run build script cannot load the TSX
  sitemap ([Rules](../rules/rules.md)), so emitting them there means keeping a second route
  table, and the protocol XML is fixed mechanism over data the declaration owns.
  Metadata stays opaque both times:
  sitemap.xml reads only routes, and a feed's facts arrive as FeedEntry data
  the consumer-project maps from its own metadata — which is also where the
  publishing modes live (subsets, overridden dates, entries with no page behind them),
  as plain TypeScript rather than options. Also rejected: a field on the
  Sitemap declaration for the canonical base (deploy policy is site.ts's,
  arriving as an option of `build`, as `robots` does, while the sitemap's `siteUrls` has
  every address and is the same for all of them), and "item" as the row noun (RSS
  2.0's element; the emitted document is Atom, whose element is `<entry>` —
  names that surface in output are the declared names)
- route ownership — the sitemap has every page's route, and `src` says which file
  the page is, so a link to a file finds the page and then its route. Rejected:
  filesystem-only routing (inverts "the site IS this list", and a move would
  silently change URLs with no declared act behind it); routes without `src`, the v1
  state (a link to a file couldn't be checked, and a dangling md and TSX route link
  both shipped clean, probed 2026-08-02); and a route derived from the page's folder
  unless the page declared one, which was here until the end of 2026. It made every
  site give each page a folder of its own, and an address could come from a name
  that nobody had thought of as one. `withRoutesFromFiles` does the same job when a
  site calls it. It takes the whole list of pages, and not one page's `src`, so that
  a page with a route of its own is left alone, and so that tsc checks each page in
  the list
- which page a `.md` file belongs to is read from Vite's module graph: it's the
  page whose own module imports the file. Rejected: the page in the same folder,
  because pages can share one; the page with the same name, because that's a
  convention nobody asked for; a list that the site writes, because the import
  already says it; and counting the imports of the page's components as well,
  because a component is often on many pages. An island's function doesn't need the graph,
  because an import carries the reference. A link in
  markdown has no import to do that
- `Page.src` takes `import.meta`, not a path string and not
  `import.meta.url` — it's the platform's own
  module-identity object: the same token is correct in
  every page module, and a string-typed field would invite the unchecked
  literal the rule exists to forbid
- render-time route resolution rides a slot of its own, node's AsyncLocalStorage, and
  not React context — routeTo and the md link wrapper run once per link, often inside a
  map, where hook rules forbid a context read. A site's transforms and checks use the
  same slot, outside of any render. Rejected: a module-level variable, which was here
  until transforms were. A transform can wait for something, and dev can make another page
  in the meantime. There's one slot for the whole process, and not one for each copy of
  the module, because a package from npm that imports Hardkopy gets a copy of its own.
  Also rejected: threading the table through the vocabulary's props (the boundary would
  carry mechanism)
- a site's [transforms](../transform/transform.md) are functions that take and return
  what people know: TSX with React's types, `URL`, and the site's own pages. Rejected:
  only an untyped tree to search (it's unpleasant to write, and tsc can't help); one
  `Context` with everything in it, for every transform (half of it only makes sense for
  links); a type with a kind for everything that a link can lead to (all new words, and
  `URL` and the page say enough); and transforms that run by default, or that have a
  priority (nobody can tell from the list what runs, and when)
- colours for code are a transform that a site makes from Shiki's own rehype plugin.
  Rejected: a `highlight` option for `build` and a `useHighlight` hook, which were here
  until the end of 2026. Every site installed Shiki's 14 packages, also one without any
  code, and could only choose a theme and languages
- `openInNewTab` takes the icon as an argument. Rejected: a second transform that adds it.
  Both would have to work out whether a link is to another website, and a site can't do
  that easily: it can have several addresses, and one build may not be told any
- a change that a transform makes in an island is printed, and doesn't stop the build.
  Rejected: refusing it. The island can be somebody else's component, and then one link in
  it would mean that the site can't use `openInNewTab` at all
- where each element is written is noted beside the page while it renders, by a JSX runtime
  that only the build uses. Rejected: marking each element in the HTML with its file and
  line, and taking the marks out again. What a framework rendered in an island has to stay
  exactly as it was, and a rehype plugin can drop a mark. Also rejected: taking any line with
  the same text for the place. It's right often enough for a guess, and an error calls it one
- Hardkopy doesn't validate HTML ([Goal](../goal/goal.md), "What Hardkopy doesn't check").
  Rejected: a check that no element is where HTML doesn't allow it, such as a `<div>` in a
  `<p>`. It was built in December 2026, because of one confusing message, and taken out
  before anyone used it. It was well over 100 lines about HTML, which is what
  existing tools are for. They can't see this kind in `out/site/`, because Hardkopy writes
  the page as a browser would repair it, and that's accepted until it's a real problem
- md link forms — relative = file ref (the filesystem is markdown's native
  resolver: completes, navigates, rename-updates), '/'-rooted = route ref
  (checked at compose). Rejected: source paths rooted at
  the consumer-project's folder (no two tools agree what '/' means — IDEA
  content root, VS Code workspace, GitHub repo — so the form is never reliably
  native, and for a consumer-project in a subfolder of its repo they all differ
  from its folder), route-only checking (loses the while-writing half
  entirely), and naming a folder (with `design.tsx` beside `design/goal.tsx`, a link
  to `./design/` led to the goal page without a word, and on GitHub it shows a list
  of files)
- a site's prefix, the folder of its domain that it's published in
  ([Website lifecycle](../website-lifecycle/website-lifecycle.md)), is added by the build. Rejected: a
  tool that adds it to the finished output at deploy, so that one output works at
  any address. The build writes most of a site's URLs, so it can write them
  right. A later tool has to find them in finished files, and in a script it
  can't tell a URL from other text. The cost, one build per address, is accepted:
  kopi.cloud already has a build for each of its environments
- the prefix is read from `canonicalBase`, and isn't an option of its own — a
  consumer-project already gives the build the site's address there, for
  `sitemap.xml` and the feeds. A second option could disagree with it
- the list of a site's own addresses is `siteUrls`, because a site's address is
  called its site URL in many tools. Rejected: "published at", which reads as a
  date beside a feed entry's `published`; "canonical bases", because a test site is
  published too and isn't canonical; and `ownUrls`, which doesn't say what the
  site owns
- a typed URL that lacks the prefix is refused, not repaired. Rejected: adding the
  prefix silently. A link that quietly becomes another one is confusing to read,
  and makes people wonder what other hidden rules there are. Vite repairs such a
  URL in its dev server, so dev switches that off
- a route and a redirect are declared without the prefix: `/old-name`, and not
  `/hardkopy/old-name`. They say which page is meant within the site, and aren't
  links. This was close: the author saw arguments for both forms
- an internal link to a redirect's `from` is fatal, not followed —
  redirects serve stale inbound URLs from the outside world; accepting
  them as link targets would let the site's own links rot one hop at a
  time. Dev serves a redirect as the artifact's stub rather than a live
  302, for parity
- the tools that test and lint Hardkopy are an npm project of their own, in
  `hardkopy/`, and not an npm workspace. A workspace would save the developer the
  second `npm install`. But npm also installs workspaces on every machine that
  installs Hardkopy, and a consumer-project must not depend on the tools
  ([Rules](../rules/rules.md)). Also rejected: a workspace with `workspaces=false` in
  `.npmrc`. npm 12.2.3 then didn't install the tools, but it still looked them up,
  and a tool that didn't exist stopped the consumer-project's install
- the test suite isolates in a container, not by port plumbing. Ephemeral
  ports (`port: 0`, the verbs returning what they bound) rejected: an
  interface change and spawn-boundary plumbing to buy what a namespace gives
  free, and behavioural where the property should be structural — an edit can
  reintroduce a host probe, but cannot reach across a namespace.
  Servers-in-containers with the test process on the host (the testcontainers
  shape) rejected: the dev family edits files the server watches, and a host
  write through a mount is the one path where the container-side watcher
  reliably misses. Fixed test-only ports rejected: a leaked child reproduces
  the original collision abort against the next run

