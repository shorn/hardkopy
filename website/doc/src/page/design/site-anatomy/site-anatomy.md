# Site anatomy

What a consumer-project looks like from its root down, and how the common
changes land in it. A consumer-project is a project that depends on Hardkopy, and
the site is what it builds ([Model](../model/)). Most of the examples are from
kopi.cloud, the site Hardkopy was written for.

## The root

```
my-project/
  package.json        bootstrap: Hardkopy as a dependency, imports map (#src/*),
                      scripts = the verbs
  .npmrc              bootstrap: lets npm install Hardkopy from git
  tsconfig.json       bootstrap: rootDirs [src, out/sidecar]; allowArbitraryExtensions
  vite.config.ts      bootstrap: markdownPlugin({ vocabulary }); framework plugins, path-scoped
  eslint.config.js    bootstrap: import rules (parent bans, no tooling in src/)
  script/             the verb scripts: prepare.ts  build.ts  dev.ts  preview.ts
  public/             served verbatim at its own names; the compiler never touches it
  out/                machine-owned: asset-root/  sidecar/  bundle/  site/  test-results/
  src/                the program
```

- `script/` files are thin: import a tooling verb, pass its options —
  `root`, the sitemap module path, the asset-store location, and the facts
  from site.ts (`highlight`, `canonicalBase`) — and call it
- everything under `src/` is the typed program; everything above it is
  bootstrap or output ([Model](../model/) membership tests)

## Installing Hardkopy

- A consumer-project installs Hardkopy from Hardkopy's git repo, and npm compiles
  it during the install. These lines go in the consumer-project's `package.json`:

  ```json
  {
    "scripts": {
      "update-hardkopy": "npm update hardkopy --allow-git=all"
    },
    "devDependencies": {
      "hardkopy": "github:shorn/hardkopy#main"
    },
    "allowScripts": {
      "github:shorn/hardkopy": true
    }
  }
  ```

- This line goes in the consumer-project's `.npmrc`:

  ```ini
  allow-git=root
  ```

- `allow-git` lets npm fetch packages from git, which npm 12 refuses by default.
  `root` only allows the ones that the consumer-project lists itself, and not the
  ones that its other packages ask for.
- `allowScripts` lists the packages whose install scripts npm may run, and one
  such script compiles Hardkopy. npm 12.2.3 runs that one even if it isn't listed,
  and then prints a warning that it was blocked.
- The part after `#` is a branch, tag or commit id of Hardkopy's repo. A fork is
  named the same way, on both lines.
- `package-lock.json` records the exact commit, and the consumer-project stays on
  it. To move to the newest commit of the branch, run `npm run update-hardkopy`. To
  move to another branch, tag or commit, change the line and run the same script.
  - A plain `npm install` stops with the error `EALLOWGIT` when the line names
    another branch, tag or fork, because `allow-git=root` doesn't let npm replace
    one commit of Hardkopy with another. The script allows `all` for that one
    command. npm doesn't stop if the line now names a commit by its full id.
- The consumer-project's code imports a region by the package's name, as in
  `import { build } from 'hardkopy/tooling/build'`.
- A consumer-project also lists `react`, `react-dom` and `vite` itself. Hardkopy
  uses the consumer-project's copies, because React breaks when one page mixes two
  copies of it.
- npm can print "up to date" and leave the wrong Hardkopy installed, after a
  `git switch` or `git pull` changes which one the consumer-project names.
  - npm normally goes by the commit id. Once another tool has written into
    `node_modules`, as Vite does, npm goes by the version number, and that is
    `0.0.0` for every Hardkopy ([Rules](../rules/) says why).
  - The fix is `npm ci`, which deletes `node_modules` and installs again. A CI
    job should always use it.
- Installing with `--ignore-scripts`, or with `ignore-scripts=true` in the
  consumer-project's `.npmrc`, leaves Hardkopy without any code, and npm still
  reports success.
- To try a change to Hardkopy in a consumer-project before pushing it, run
  `npm install --no-save ../hardkopy` in the consumer-project, with the path of a
  local Hardkopy folder, and keep `npm run watch` running in that folder. A plain
  `npm install` in the consumer-project goes back to the Hardkopy in its lock file.

## src/ — the program

```
src/
  site.ts             the facts: title, per-deploy records, locale, highlight
                      policy, routeOf — plain TS, loadable by bare node
  sitemap.tsx         THE declaration: default-exports Sitemap — pages,
                      shell, site pack, feeds; sections spread in as tables
  nav.ts              the chrome's link tables, derived from page identities
  section.ts          the section-entry shape the help/blog tables share
  md-vocabulary.tsx   markdown({ link, inlineCode, codeBlock, image }) → { md, compileMd }
  pack.ts             the site pack: pack(import.meta, { Menu: activateMenu });
                      imports global.css so chrome styles ship with it
  global.css          chrome styles; @font-face url() into ../out/asset-root/
  component/          Shell.tsx (the shell + layout switch), the app bars and
                      footers, ArticleHeader, prose, CodeBlock
  island/             chrome island halves: Menu.tsx (markup), activate-menu.ts
  page/               one directory per page — the dir's path below page/ is
                      the route ('/', /help/x, year-nested /blog/2022/x)
```

- reading order for a stranger: `sitemap.tsx` (what exists), `site.ts` (the
  facts), `pack.ts` (what every page ships), then any page
- the shell is a component of the consumer-project like any other; Hardkopy hands it
  `(body, metadata, assets)` and never dictates markup
- a page declared inline in `sitemap.tsx` (the home page, here and in the
  fixtures) carries the sitemap module's own identity — `src: import.meta`
  on the row — so `src/` itself is that page's directory, and only one page
  may be declared this way

## A sectioned site

Sections need no new machinery — kopi.cloud's help and blog are exactly
this: each section's index page owns its table of entries, and the root
sitemap spreads the tables into rows. Each directory owns its table of
pages, parent tables include their children's, and the root includes every
section's — one value, many files:

```
src/
  sitemap.tsx            the root value: home, about, and the guide section's pages
  about/index.tsx
  guide/
    pages.tsx            the guide section's table; includes advanced/'s pages
    index.tsx  setup/  deploy/
    advanced/
      pages.tsx          the sub-section's table — same shape, one level down
      tuning/  scaling/
```

```tsx
// sitemap.tsx — composes, doesn't contain
import { guidePages } from './guide/pages.tsx';
export default {
  pageRoot: new URL('.', import.meta.url).href,
  pages: [home, about, ...guidePages],
  shell,
  pack: sitePack,
} satisfies Sitemap<PageMetadata>;

// guide/pages.tsx — owns its rows, spreads its sub-section
import { advancedPages } from './advanced/pages.tsx';
import setup, { src as setupSrc } from './setup/index.tsx';
export const guidePages: Page<PageMetadata>[] = [
  { src: guideSrc, metadata, body: GuideIndex },            // route derives: /guide
  { src: setupSrc, metadata, body: setup },                 // /guide/setup
  { src: deploySrc, metadata, body: deploy, pack: deployPack },
  ...advancedPages,
];
```

- packs are depth-independent: the site pack plus at most one per page;
  section sharing is code, never hierarchy
  - several rows may reference one pack module — one bundle, many pages
  - a page's pack may spread a shared islands table into its own
    (`...guideIslands`, imported via `#src/...` — the `..`-ban keeps the
    dependency in the import line)
  - either way the bundler splits shared modules into a common chunk
- every page carries its identity — `export const src = import.meta;` in
  the page module, the same line everywhere — and its route either derives
  from its directory under the sitemap's `pageRoot` or is declared on the
  row, which wins. Declaring it is how files move without URLs changing;
  letting it derive is how a move visibly IS a URL change, answered with a
  declared redirect. The kopi.cloud site declares routes (its nav, index
  pages and feed need them at module scope) through one helper of its own,
  site.ts's `routeOf`
- depth never reaches Hardkopy: what arrives at the sitemap is a flat list
  of pages; nesting is file organization, and a derived route simply reads
  it back

## A plain article

```
src/page/blog/2026/tea-notes/
  index.tsx           exports src (import.meta), metadata and the body FC;
                      imports the .md files
  intro.md  brew.md   pure CommonMark; sidecars appear in the out/sidecar mirror
```

- an `.md` import is a typed component: `import Intro from './intro.md'`,
  rendered as `<Intro/>`; its constructs go through the consumer-project's
  md-vocabulary
- prose in one article links another by its source —
  `[the gradle article](../java17-gradle-upgrade/index.tsx)` — the form an
  editor completes, navigates and validates; the build emits the URL of the
  target's actual route
- publish: write the two files, add one entry in the section's table (a
  marketing page gets its row in `sitemap.tsx` directly); the section
  index, the sitemap row and the feed follow from the entry
- no pack on the row → the page ships the site pack only; if no pack
  anywhere declares islands, no JavaScript ships at all (a pack with an
  empty islands table still ships its css)
- every article is a directory, even a one-file one: the directory is the
  page's identity — what links resolve against, what its route derives
  from — and two pages may never share one

## An island-bearing article

No page on kopi.cloud ships an island today (the chrome menu is the only live
island); the shape, proven by the suite's island fixtures, is:

```
src/page/blog/2026/version-explorer/
  index.tsx                    body: md imports, md`` inline, <VersionExplorerIsland/>
  intro.md …                   prose, untouched by any of this
  island/                      everything that exists because this article is interactive
    pack.ts                    default: pack(import.meta, { VersionExplorer:
                               reactActivate(VersionExplorer) }); imports the css
    VersionExplorer.tsx        the component (plain React; prerendered and shipped)
    VersionExplorerIsland.tsx  build-time emitter; the canonical name pin:
                               import type explorerPack from './pack.ts';
                               reactIsland('VersionExplorer' satisfies keyof
                               typeof explorerPack.islands, VersionExplorer)
                               (type-only import — erased, no runtime cycle)
    version-explorer.css       island styles; ship via the pack's import
```

- the `island/` dir keeps machinery out of the prose posture's way; its
  test: would this file exist if the article were not interactive?
- the page row gains `pack: explorerPack` (a typed import of `island/pack.ts`)
- what ships where: this page loads the site pack plus its own; every other
  page is unchanged

## A framework Hardkopy has never seen

The general case needs no ceremony: an activation that imports a library
ships it in its pack automatically. A new UI framework is the extreme case;
even so, adding a Solid island touches no Hardkopy code:

- `island/Counter.tsx` — the Solid component
- `island/solid-activate.ts` — the consumer-project's own adapter, a few lines
  wrapping Solid's hydrate into an `Activate` (the Preact adapter in the frameworks
  test fixture is the live proof of this shape)
- `island/CounterIsland.tsx` — emitter via `<Island name html={…}/>` using
  Solid's own render-to-string
- `island/pack.ts` — `pack(import.meta, { Counter: solidActivate(Counter) })`
  plus the css import
- vite.config.ts — the bootstrap edit: scope the Solid plugin to this
  article's island dir and exclude the dir from the React plugin. Framework
  compilers are bundler wiring; this is the one step that lives in the
  bootstrap, and the config file is where that scoping lives
  - the React exclusion buys one thing: without it, Fast Refresh claims those
    files can redraw themselves in place and then silently fails on a dev edit
  - so it is needed only where non-React code runs in a browser, never for a
    build-time-only file
- result: the Solid runtime, Counter and its css ship only on this article's
  page
