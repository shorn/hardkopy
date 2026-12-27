# Decisions

Why the contested calls went the way they did. Read this before changing a
name or a mechanism: the locally obvious simplification is often one that was
already tried and rejected here.

One kind of entry only: an alternative that was considered and lost, which
leaves no code to attach its reasoning to. Anything with a thing to attach to
goes there instead — a constraint becomes a rule with its because in
[Rules](../rules/), an accepted limit becomes a rough edge in
the [design overview](../), something deferred goes to [todo.md](https://github.com/shorn/hardkopy/blob/main/hardkopy/doc/todo.md)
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
interface regions plus an internal/ fence; dissolving makeRender; Shell;
bundle and prerender as phase names; a level's shipped set as one module; the
cached-asset list as a declaration; a highlighting policy type.

## The contested calls

- pack references — the decisive question. Three candidates bet on a literal
  `() => import('./pack.ts')` thunk with the specifier statically extracted;
  every reviewer flagged it unproven and load-bearing (a transformed closure
  yields no module id without source parsing; evaluating it yields a
  namespace, not a path). Rejected as the typed-holes lesson repeated: a
  mechanism grounded in no principle. Also rejected: `import.meta.resolve`
  (tooling-checked, invisible to types), bare paths (v1's admitted
  violation), module-graph reverse lookup (reflection magic). Chosen:
  `pack(import.meta, …)` — a typed static import carries the reference
  (red squiggle, go-to-definition), and the platform's own module-identity
  object carries the file location. Explicit, checkable, no parsing
- the shipped-set noun — "pack" over "shipment" (coined, longer), "package"
  (collides with npm beside package.json), "bundle" (already the phase and
  its output). Cost accepted: one orientation sentence pins it; `npm pack`
  adjacency is cousin-not-collision, in the spirit of the
  reuse-the-ecosystem commitment in [Goal](../goal/)
- region names — declaration/ (not model/: abstract; not manifest/: freed
  word), build-library/, tooling/ (not command/: the markdown plugin is not
  a verb; not build/: four-way axis collision killed it in two attacks),
  browser/ (not runtime/: packs legitimately import the React adapter, so
  "never operated" would lie; the environmental test doesn't)
- build-library/ over library/ — the compound-word rule adopted: bare
  "library" means any dependency in the ecosystem, and the design wants
  that sense free for what packs carry; the ecosystem keeps the bare word,
  Hardkopy takes the compound. Bare build/ stays dead (the verb collision
  above); the compound reads as neither the verb nor an output dir.
  md-vocabulary.tsx was the precedent
- four interface regions, not three — the frame said three; the fourth
  (build-library/, called from program code during prerender) existed in v1 as
  real exports, and every carve that hid it produced membership-test
  contradictions. The cold readers guessed all four correctly from names
  alone; the lens earns it
- two levels, not recursion — v1's model described route-manifests
  recursing to arbitrary depth, live only ever at two; v2 pins levels at
  exactly two (site, page) per build-nothing-ahead-of-need; sections
  compose as ordinary imported page tables, and the sub-site future in
  [Vision](../vision/) reopens this when it arrives
- islands stays plural, against this repo's preference for singular names
  ([the code review rules](https://github.com/shorn/hardkopy/blob/main/doc/ai/skill/code-review/skill.md)) —
  the pack table's members are named, but every access denotes the whole set
  (activate takes it, keyof sweeps it; no path access exists)
- stage over fetch — "fetch" shadows the web global and implies network for
  a local store copy (two attacks); "stage" is v1's own word, kept with its
  object stated everywhere. The target was `src/asset/cached/` fed by a
  declared `cachedAssets` list until the image pipeline: store keys became
  site tree paths and stage became a whole-store mirror into `out/asset-root/`.
  Rejected with the list: "cache" as the concept name (the store is the
  concept — the word [Goal](../goal/) uses; the local mirror is only where it is
  reachable), per-entry `{ from, to }` destination mapping (a mapping layer
  nothing needs once keys are tree paths), and staged copies inside `src/`
  (materialised binaries in the source tree; scattered per-article dirs)
- image refs ride one plugin, not vite's asset handling — resolution and
  emission span two vite instances (host prerender, pack bundle), so one
  enforce-pre plugin claims image ids in both and a per-run collection
  carries source → URL into compose. Rejected: `?url` import queries (a
  per-file sidecar cannot match a query-suffixed specifier); `{ from, to }`
  staging destinations and materialised copies inside `src/` (a mapping
  layer, and scattered per-article dirs — store keys are tree paths
  instead, mirrored to `out/asset-root/`); per-article symlinks/junctions to
  make md preview render the clean spelling (fails seamless-on-win/osx/
  linux); `.svg` now (the task prompt's own instruction: don't design it
  out, don't build it). The md-preview trade: the literal `../out/asset-root/…`
  spelling renders in an IDE, the clean spellings do not, and all build
  identically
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
  (asset-root/, sidecar/, bundle/, site/), and phase names stay verbatim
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
- the derived documents (sitemap.xml, Atom feeds) are compose machinery, not
  scripts in the consumer-project — the node-run build script cannot load the TSX
  sitemap ([Rules](../rules/)), so emitting them there means keeping a second route
  table, and the protocol XML is fixed mechanism over data the declaration owns.
  Metadata stays opaque both times:
  sitemap.xml reads only routes, and a feed's facts arrive as FeedEntry data
  the consumer-project maps from its own metadata — which is also where the
  publishing modes live (subsets, overridden dates, entries with no page behind them),
  as plain TypeScript rather than options. Also rejected: a field on the
  Sitemap declaration for the canonical base (deploy policy is site.ts's,
  arriving as options like `highlight`), and "item" as the row noun (RSS
  2.0's element; the emitted document is Atom, whose element is `<entry>` —
  names that surface in output are the declared names)
- route ownership — derived from the page's directory by default, declared
  override wins. Rejected: filesystem-only routing (inverts "the site IS
  this list", and a move would silently change URLs with no declared act
  behind it) and declaration-only routes, the v1 state (no file → route
  mapping can exist, so the committed md source-file links could
  never build — a dangling md and TSX route link both shipped clean, probed
  2026-08-02). The middle holds both halves: `src` gives the mapping,
  `route` keeps the freedom, and an override never breaks a link because
  resolution goes file → page → actual route
- `Page.src` takes `import.meta`, not a path string and not
  `import.meta.url` — the pack-references precedent (the platform's own
  module-identity object, this file, above): the same token is correct in
  every page module, and a string-typed field would invite the unchecked
  literal the rule exists to forbid. `Sitemap.pageRoot` stays a URL string
  because no module lives at a directory to hand its identity over; the
  accepted spelling anchors it to the sitemap module itself
  (`new URL('./article/', import.meta.url).href`), and a wrong path fails
  the build's directory check rather than passing silently
- render-time route resolution rides a module slot, not React context —
  routeTo and the md link wrapper run once per link, often inside a map,
  where hook rules forbid a context read; renderToStaticMarkup is
  synchronous, so a slot set around one render cannot be observed half-set.
  Also rejected: threading the table through the vocabulary's props (the
  boundary would carry mechanism)
- md link forms — relative = file ref (the filesystem is markdown's native
  resolver: completes, navigates, rename-updates), '/'-rooted = route ref
  (checked at render and again at compose). Rejected: source paths rooted at
  the consumer-project's folder (no two tools agree what '/' means — IDEA
  content root, VS Code workspace, GitHub repo — so the form is never reliably
  native, and for a consumer-project in a subfolder of its repo they all differ
  from its folder) and route-only checking (loses the while-writing half
  entirely)
- a site's prefix, the folder of its domain that it's published in
  ([Website lifecycle](../website-lifecycle/)), is added by the build. Rejected: a
  tool that adds it to the finished output at deploy, so that one output works at
  any address. The build writes most of a site's URLs, so it can write them
  right. A later tool has to find them in finished files, and in a script it
  can't tell a URL from other text. The cost, one build per address, is accepted:
  kopi.cloud already has a build for each of its environments
- the prefix is read from `canonicalBase`, and isn't an option of its own — a
  consumer-project already gives the build the site's address there, for
  `sitemap.xml` and the feeds. A second option could disagree with it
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
  ([Rules](../rules/)). Also rejected: a workspace with `workspaces=false` in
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

