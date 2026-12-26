# Lifecycle

The phases, the workflows that sequence them, and the failure contract.

This is the lifecycle of the build.
[Website lifecycle](../website-lifecycle/) describes the chain around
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
2. generate — write sidecars (`.d.md.ts`, `.d.css.ts`) into `out/sidecar/`,
   per file, never wildcard, so every content import typechecks
3. check — tsc + eslint over the whole program
   - ecosystem tools wired directly as an npm script; no Hardkopy file
     exists for it, by design
   - optional day-to-day (the IDE checks continuously), mandatory in the
     deployment workflow
4. bundle — load the sitemap, resolve the route table (declared routes,
   derived routes, redirects — misdeclarations fatal here, before anything
   renders), then compile every declared pack into `out/bundle/`
   - synthesize the browser entry of each pack that declares islands
   - bundle each pack's import graph: hashed output, shared chunks split
   - refuse a pack whose islands lead to code that only works in a build
   - audit css `url()` refs: dangling is fatal
5. prerender — render every page in the sitemap through the shell to
   complete HTML, the declared notFound page included
   - resolve each page's lineage packs to their bundled assets
   - resolve page links: an md ref or a routeTo call becomes the target
     page's URL, and a target no page claims is fatal (the failure contract,
     below). The URL is the page's actual route, with the site's prefix in front
     when the site is in a folder of its domain
     ([Website lifecycle](../website-lifecycle/))
   - run the islands check
6. compose — assemble bundles + pages + `public/` into `out/site/`
   - refuse the site before a byte is written, so that the last good one stays:
     - for two files at one path, such as a page and a file from `public/`, or
       a file where another one needs a folder
     - for what the audit finds in the finished pages: a raw string href that
       leads nowhere, a fragment that isn't an id in the target page, a
       duplicate id, a typed URL that lacks the site's prefix, and the address
       of a project file that the site doesn't have
   - publish an imported picture only if its address is in something that the
     site has, and name the others in the output. The picture of a draft is one of
     those, because a site imports the draft to leave it out
   - emit a meta-refresh stub per declared redirect, and the notFound page
     as 404.html — both outside sitemap.xml
   - with a canonical base in the options, derives sitemap.xml from the
     declared routes and an Atom document per declared feed
   - prints the accounting: route → emitted file → pack assets

The build ends at compose. Putting `out/site/` on a host is the site owner's job
and not a phase of the build:
[Website lifecycle](../website-lifecycle/).

## Workflows and verbs

- npm scripts are the verb surface: `site:prepare`, `check`, `build`, `dev`,
  `preview`
- prepare = stage + generate. Node runs it directly, before anything is
  generated, so it cannot load the sitemap, which is a `.tsx` file.
  - Its npm script is named `site:prepare` and not `prepare`. npm runs a
    script named `prepare` during `npm install`, and stage fails on a fresh
    clone, which has no asset store yet.
- build = prepare, then Hardkopy `build()`: load the sitemap → bundle →
  prerender → compose. One shot; check is not inside it
- deployment workflow: clone → `npm install` → fetch the asset store → check
  → build → deploy
  - check and build each run prepare first.
  - Fetching the asset store and deploy are the consumer-project's own steps
    and no Hardkopy verbs.
- development workflow: prepare once, then `dev` — the same compiler in
  watch mode
  - pages prerender per request; md/css edits regenerate sidecars
  - pack-graph edits hot-update or full-reload; errors render the overlay
- preview — serve `out/site/` locally, answering each URL from the files by
  the rule in [Output format](../output-format/), compressed by the
  policy it is given; the honest look at the artifact, which itself needs
  nothing dynamic. A local tool only, never a way to host a site
  ([Website lifecycle](../website-lifecycle/))
  - the npm script builds first. Preview is used rarely — a final pass, and
    often the way a change to Hardkopy itself gets confirmed against a real
    site. A stale `out/site/` is then output from the previous machinery: it
    renders perfectly and confirms nothing, which is the one failure a last
    look cannot see. Running the script directly skips the build, which is
    what `preview()`'s own guard reports

## Failure contract

A reference is visible while writing or fatal at build. Every built failure
names its file and the nearest matching declaration where one exists, and
its phase where one phase owns it (image resolution spans host and bundle,
and route-table validation spans build and dev, so those errors name ref
and importer instead).

- typo'd content import (`./intr.md`) — while writing: no sidecar exists,
  so tsc reports module-not-found in the editor; check repeats it. On a
  fresh file the same error shows until generate has run (dev regenerates
  on save; `npm run site:prepare` covers a cold editor)
- broken css `url()` — `[bundle]` fatal: the bundler alone only warns;
  Hardkopy's audit lists every dangling ref with its stylesheet
- wrong island name — while writing where the emitter uses the canonical
  pattern (`'X' satisfies keyof typeof pack.islands`); always at
  `[prerender]`: the islands check fails any container name no lineage pack
  declares, and any island name declared by two packs on one page — both
  with the declared-name lists in the message (closes v1's convention-only
  gap)
- typo'd pack reference — while writing: the sitemap imports the pack
  module; a wrong path or shape is a tsc error
- broken md page link — while writing: a relative link names the target
  page's source file or directory, which the editor resolves natively
  (completion, navigation, rename-update). At build, the filesystem check
  fails a dangling path at transform naming the `.md` file (dev overlay,
  like images), and `[prerender]` fails a target no page claims — or a
  dangling '/'-rooted route form — with the file, the ref as written, and
  the nearest route (leaf-first: same last segment at any nesting wins)
- broken TSX page link — while writing where the typed idiom is used
  (import the target's `export const src = import.meta;`, write
  `href={routeTo(src)}`): a deleted or moved target is a tsc error, and
  `[prerender]` fails a src no page claims. A raw string href is caught by
  the compose audit instead
- dangling emitted href — `[compose]` audits every '/'-rooted `<a href>` in
  every rendered page against the declared routes and every file the
  artifact serves, before anything is written: a miss is fatal with the
  leaf-first hint, a link to a redirect's `from` is fatal naming the real
  target, a link to a page's own file (`/about.html`) is fatal naming the
  page's URL, a `#fragment` must be an id in the target page's HTML (or `#top`,
  which a browser knows), and a duplicate id within one page is fatal. All
  failures are collected and reported in one refusal. Scope is rooted hrefs: a
  scheme is external by definition, and a relative href has no meaning to hold
  it to, because it resolves against whatever URL the page was reached by
  - a heading written in markdown has an id, made from its words by the rule
    that GitHub and VS Code use
  - a heading gets a number at the end of its id, as in `price-1`, when something
    else on the page has the same id. The site's own element keeps the id, such as
    a `<section>` around the markdown, and among headings the first one does
- typed URL without the site's prefix, on a site in a folder of its domain
  ([Website lifecycle](../website-lifecycle/)) — fatal, and the message gives
  the URL to write instead. `[prerender]` refuses it in a markdown link, naming
  the `.md` file. `[compose]` refuses it in a link in TSX, in the same refusal as
  a dangling href, and in the other attributes that a browser takes a URL from,
  such as an image's `src` or a form's `action`. internal/link-audit.ts has the
  whole list. A URL inside a script, a `<style>` or a `srcdoc` isn't checked
- address of a project file that the site doesn't have, such as `/src/clip.mp4` —
  that is what an import gives for anything but a picture, and dev serves it.
  `[compose]` refuses the page that has it, also if it is in the props of an
  island, and says to put the file in `public/`
  - a form's action isn't searched for one. What answers a form is a program on
    the host, and the author can have that in the project
- build-only code in an island — `routeTo` and markdown need the list of the
  site's pages, which a browser doesn't have. Fatal in the bundle, naming the
  files from the pack to it. dev doesn't bundle, so there the overlay shows it
  when the island uses it
  - it is fatal even if the island doesn't use that code, as when it only takes a
    title from the file of a page that has markdown. The page has to give it the
    title as a prop. So the text of a page never ends up in a script
  - a pack without islands can lead there, because the build doesn't publish its
    script. No browser would run it
- misdeclared page identity or route — fatal as the route table resolves,
  before any page renders (and on dev's first request): a page without its
  `src`, two pages claiming one directory, colliding routes, a routeless
  page with no pageRoot to derive from, a redirect whose `to` is not a
  declared route or whose `from` shadows one
- unregistered route — structurally impossible to half-do: the pages list is
  the only registration, so an unlisted article is dead code; the compose
  accounting makes absence visible
- dangling image ref — while writing: a typo'd TSX image import has no
  sidecar, so tsc reports it in the editor. At build, a relative ref (TSX
  import or md `![]()`) resolves literally then against `out/asset-root/`,
  and an absolute ref (`/asset-root/…` in md, `#asset-root/…` in TSX)
  resolves in the asset root directly: dangling is fatal naming ref and
  importer (the `.md` file for prose); a relative ref existing in both
  trees is fatal as ambiguous, naming both candidates
- rooted md image ref outside `/asset-root/…` — fatal at transform, naming
  the `.md` file: a prose ref is relative, `/asset-root/…`, or http(s),
  nothing else; a file that isn't one of the kinds of picture that Hardkopy
  publishes (`internal/image-kind.ts`) is refused the same way

## The build accounts for itself

- the accounting (compose, above) answers "what did my declaration become"
  in the build output, not by inspecting `out/`
- `out/` is machine-owned and disposable; nothing in it is edited, nothing
  in it is imported except sidecars via the tsconfig rootDirs overlay
