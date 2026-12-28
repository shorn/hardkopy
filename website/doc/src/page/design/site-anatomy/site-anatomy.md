# Site anatomy

What a consumer-project looks like from its root down, and how the common
changes land in it. A consumer-project is a project that depends on Hardkopy, and
the site is what it builds ([Model](../model/model.md)). Most of the examples are from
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
  out/                machine-owned: asset-root/  sidecar/  compiled/  site/  test-results/
  src/                the program
```

- `script/` files are thin: import a tooling verb, pass its options —
  `root`, the sitemap module path, the asset-store location, and the facts
  from site.ts (`canonicalBase`) — and call it. Give `build` and
  `dev` the same options, or dev can refuse a site that builds, and the other way
  around
- everything under `src/` is the typed program; everything above it is
  bootstrap or output ([Model](../model/model.md) membership tests)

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
  such script compiles Hardkopy.
- The part after `#` is a branch, tag or commit id of Hardkopy's repo. A fork is
  named the same way, on both lines.
- `package-lock.json` records the exact commit, and the consumer-project stays on
  it. To move to the newest commit of the branch, run `npm run update-hardkopy`. To
  move to another branch, tag or commit, change the line and run the same script.
  - A plain `npm install` stops with the error `EALLOWGIT` when the line has
    changed, because `allow-git=root` doesn't let npm replace one commit of
    Hardkopy with another. The script allows `all` for that one command.
- The consumer-project's code imports a region by the package's name, as in
  `import { build } from 'hardkopy/tooling/build'`.
- A consumer-project also lists `react`, `react-dom` and `vite` itself. Hardkopy
  uses the consumer-project's copies, because React breaks when one page mixes two
  copies of it.
- npm can print "up to date" and leave the wrong Hardkopy installed, after a
  `git switch` or `git pull` changes which one the consumer-project names.
  - npm normally goes by the commit id. Once another tool has written into
    `node_modules`, as Vite does, npm goes by the version number, and that is
    `0.0.0` for every Hardkopy ([Rules](../rules/rules.md) says why).
  - The fix is `npm ci`, which deletes `node_modules` and installs again. A CI
    job should always use it.
- Installing with `--ignore-scripts`, or with `ignore-scripts=true` in the
  consumer-project's `.npmrc`, leaves Hardkopy without any code, and npm still
  reports success.
- To try a change to Hardkopy in a consumer-project before pushing it, run
  `npm install --no-save ../hardkopy` in the consumer-project, with the path of a
  local Hardkopy folder, and keep `npm run watch` running in that folder. A plain
  `npm install` in the consumer-project goes back to the Hardkopy in its lock file.
  - `tsc` then finds two copies of React's types, because the local Hardkopy has its
    own. If the site has a [transform](../transform/transform.md) with `<a {...props}>`
    in it, `tsc` says that one `Ref` isn't assignable to the other. These lines under
    `compilerOptions` in the consumer-project's `tsconfig.json` make it use one copy:

    ```json
    "paths": {
      "react": ["./node_modules/@types/react/index.d.ts"],
      "react/*": ["./node_modules/@types/react/*.d.ts"]
    }
    ```

## src/ — the program

```
src/
  site.ts             the facts: title, per-deploy records, locale, routeOf —
                      plain TS, loadable by bare node
  sitemap.tsx         THE declaration: default-exports Sitemap — pages,
                      layout, site bundle, feeds, transforms; sections spread in as
                      tables
  nav.ts              the chrome's link tables, derived from page identities
  section.ts          the section-entry shape the help/blog tables share
  md-vocabulary.tsx   markdown({ link, inlineCode, codeBlock, image }) → { md, compileMd }
  bundle.ts           the site bundle: bundle(import.meta, { Menu: activateMenu });
                      imports global.css so chrome styles ship with it
  global.css          chrome styles; @font-face url() into ../out/asset-root/
  component/          Layout.tsx (the layout, and its variants), the app bars and
                      footers, ArticleHeader, prose, CodeBlock
  island/             chrome island halves: Menu.tsx (markup), activate-menu.ts
  page/               the pages, in whatever files and folders suit the site
```

- reading order for a stranger: `sitemap.tsx` (what exists), `site.ts` (the
  facts), `bundle.ts` (what every page ships), then any page
- the layout is a component of the consumer-project like any other; Hardkopy hands it
  `(body, metadata, assets)` and never dictates markup
- a page declared inline in `sitemap.tsx` (the home page, here and in the
  fixtures) carries the sitemap module's own identity — `src: import.meta`
  on the row. If two pages are declared this way, nothing can link to either of
  them by its file, only by its address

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
  pages: [home, about, ...guidePages],
  layout,
  bundle: siteBundle,
} satisfies Sitemap<PageMetadata>;

// guide/pages.tsx — owns its rows, spreads its sub-section
import { advancedPages } from './advanced/pages.tsx';
import setup, { src as setupSrc } from './setup/index.tsx';
export const guidePages: Page<PageMetadata>[] = [
  { route: '/guide', src: guideSrc, metadata, body: GuideIndex },
  { route: '/guide/setup', src: setupSrc, metadata, body: setup },
  { route: '/guide/deploy', src: deploySrc, metadata, body: deploy, bundle: deployBundle },
  ...advancedPages,
];
```

- bundles are depth-independent: the site bundle plus at most one per page;
  section sharing is code, never hierarchy
  - several rows may reference one bundle module, and their pages load the same files
  - a page's bundle may spread a shared islands table into its own
    (`...guideIslands`, imported via `#src/...` — the `..`-ban keeps the
    dependency in the import line)
  - either way the bundler splits shared modules into a common chunk
- every page carries its identity — `export const src = import.meta;` in
  the page module, the same line everywhere — and its row in the sitemap has
  its route. So a file can move or be renamed, and the page's address stays
- a site that would rather not type its routes can work them out from its files.
  Hardkopy ships a function for that, and never calls it itself:

  ```tsx
  import { withRoutesFromFiles } from 'hardkopy/declaration/routes-from-files';

  const pageRoot = new URL('./page/', import.meta.url);

  pages: withRoutesFromFiles([home, why, { ...about, route: '/about-us' }], pageRoot),
  ```

  - `page/intro/why.tsx` and `page/intro/why/index.tsx` both give `/intro/why`.
  - Renaming the file then changes the page's public address, and breaks the links
    that other websites have to it. Declare a redirect from the old address, or
    give that one page a route of its own, as `about` has above. Such a page can be
    anywhere, and not only in `page/`.
  - It's a few lines, so a site that wants another rule writes its own function.
    kopi.cloud has one, `routeOf` in its site.ts, which goes by the page's folder
- depth never reaches Hardkopy: what arrives at the sitemap is a flat list
  of pages, and nesting is file organization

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
- prose in one article links another by its source, which an editor completes,
  navigates and validates. The build writes the URL of the page's route. A link can
  name:
  - the page's own file: `[the gradle article](../java17-gradle-upgrade/index.tsx)`
  - a `.md` file that the page's own file imports:
    `[the gradle article](../java17-gradle-upgrade/intro.md)`. On GitHub it leads to
    the text and not to the code. If two pages import one file, a link to it stops
    the build, and names both
- a link can't name a folder. The build stops, and names the files that the link could
  name in its place
- a page's own file has to import the page's `.md` files itself. If the page gets one
  in another way, through a component, a file that only re-exports it, a table or a
  computed `import()`, Hardkopy doesn't know that it's this page's. A link to it then
  stops the build, or leads to another page without a message, if that page's own file
  imports it
- a link can end in a fragment, as in `./intro.md#setup`, if an element on the page
  has that id. Hardkopy gives headings no ids, so a link to a heading works on GitHub
  and stops the build here
- publish: write the two files, add one entry in the section's table (a
  marketing page gets its row in `sitemap.tsx` directly); the section
  index, the sitemap row and the feed follow from the entry
- no bundle on the row → the page ships the site bundle only; if no bundle
  anywhere declares islands, no JavaScript ships at all (a bundle with an
  empty islands table still ships its css)
- an article has a folder of its own here because it has several files. Hardkopy
  doesn't ask for that: small pages can share a folder, as `what.tsx` and `why.tsx`
  do in [src/page/intro/](https://github.com/shorn/hardkopy/tree/main/website/doc/src/page/intro)
  of this site

## An island-bearing article

No page on kopi.cloud ships an island today (the chrome menu is the only live
island); the shape, proven by the suite's island fixtures, is:

```
src/page/blog/2026/version-explorer/
  index.tsx                    body: md imports, md`` inline, <VersionExplorerIsland/>
  intro.md …                   prose, untouched by any of this
  island/                      everything that exists because this article is interactive
    bundle.ts                  default: bundle(import.meta, { VersionExplorer:
                               reactActivate(VersionExplorer) }); imports the css
    VersionExplorer.tsx        the component (plain React; prerendered and shipped)
    VersionExplorerIsland.tsx  build-time emitter; the canonical name pin:
                               import type explorerBundle from './bundle.ts';
                               reactIsland('VersionExplorer' satisfies keyof
                               typeof explorerBundle.islands, VersionExplorer)
                               (type-only import — erased, no runtime cycle)
    version-explorer.css       island styles; ship via the bundle's import
```

- the `island/` dir keeps machinery out of the prose posture's way; its
  test: would this file exist if the article were not interactive?
- the page row gains `bundle: explorerBundle` (a typed import of `island/bundle.ts`)
- what ships where: this page loads the site bundle plus its own; every other
  page is unchanged

## A framework Hardkopy has never seen

The general case needs no ceremony: an activation that imports a library
ships it in its bundle automatically. A new UI framework is the extreme case;
even so, adding a Solid island touches no Hardkopy code:

- `island/Counter.tsx` — the Solid component
- `island/solid-activate.ts` — the consumer-project's own adapter, a few lines
  wrapping Solid's hydrate into an `Activate` (the Preact adapter in the frameworks
  test fixture is the live proof of this shape)
- `island/CounterIsland.tsx` — emitter via `<Island name html={…}/>` using
  Solid's own render-to-string
- `island/bundle.ts` — `bundle(import.meta, { Counter: solidActivate(Counter) })`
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
