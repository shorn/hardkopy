# Site anatomy

What a consumer-project looks like from its root down, and how the common
changes land in it. A consumer-project is a project that depends on Hardkopy, and
the site is what it builds ([Model](../model/model.md)). Most of the examples are from
kopi.cloud, the site Hardkopy was written for.

## The root

```
my-project/
  package.json        bootstrap: Hardkopy as a dependency, imports map (#src/*, #public/*),
                      scripts = the verbs
  .npmrc              bootstrap: lets npm install Hardkopy from git
  tsconfig.json       bootstrap: rootDirs [src, out/sidecar]; allowArbitraryExtensions
  vite.config.ts      bootstrap: markdownPlugin({ vocabulary }); framework plugins, path-scoped
  eslint.config.js    bootstrap: import rules (parent bans, no tooling in src/)
  script/             the verb scripts: prepare.ts  build.ts  dev.ts  preview.ts
  public/             published as it is, at its own names
  out/                machine-owned: asset-root/  sidecar/  public-sidecar/  compiled/  site/  test-results/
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
                      layout, stylesheets, feeds, transforms; sections spread in as
                      tables
  nav.ts              the chrome's link tables, derived from page identities
  section.ts          the section-entry shape the help/blog tables share
  md-vocabulary.tsx   markdown({ link, inlineCode, codeBlock, image }) → { md, compileMd }
  global.css          chrome styles, which sitemap.tsx lists; @font-face url() into ../out/asset-root/
  component/          Layout.tsx (the layout, and its variants), the app bars and
                      footers, ArticleHeader, prose, CodeBlock
  search/             a part of the chrome with an island: SearchBox.tsx (what the page
                      has), set-up-search.ts (what the browser does with it)
  page/               the pages, in whatever files and folders suit the site
```

- reading order for a stranger: `sitemap.tsx` (what exists), `site.ts` (the
  facts), then any page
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
  stylesheets: [globalCss],
} satisfies Sitemap<PageMetadata>;

// guide/pages.tsx — owns its rows, spreads its sub-section
import { advancedPages } from './advanced/pages.tsx';
import setup, { src as setupSrc } from './setup/index.tsx';
export const guidePages: Page<PageMetadata>[] = [
  { route: '/guide', src: guideSrc, metadata, body: GuideIndex },
  { route: '/guide/setup', src: setupSrc, metadata, body: setup },
  { route: '/guide/deploy', src: deploySrc, metadata, body: deploy, stylesheets: [deployCss] },
  ...advancedPages,
];
```

- pages share stylesheets and islands by importing them, and never by where they are. A
  file that two scripts import becomes a file of its own, so a browser loads it once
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
- the page has only the site's stylesheets, unless its row lists more, and no JavaScript,
  unless there's an island on it or in the layout
- an article has a folder of its own here because it has several files. Hardkopy
  doesn't ask for that: small pages can share a folder, as `what.tsx` and `why.tsx`
  do in [src/page/intro/](https://github.com/shorn/hardkopy/tree/main/website/doc/src/page/intro)
  of this site

## An article with an island

```
src/page/blog/2026/version-explorer/
  index.tsx                      the page: the .md imports, and the island
  intro.md …                     prose, untouched by any of this
  VersionExplorer.tsx            the component. The build renders it, and the browser
                                 takes it over
  hydrate-version-explorer.ts    browserFunction(import.meta, hydrateWithReact(VersionExplorer))
  version-explorer.css           its styles. The page lists them
```

```tsx
import versionExplorerCss from './version-explorer.css';

export const stylesheets = [versionExplorerCss];

export const body = () => (
  <>
    <Intro />
    <FunctionRenderedIsland
      startedBy={islandStarter}
      on={visible}
      props={{ latest: '26' }}
      renderInBuild={renderWithReact(VersionExplorer)}
      runInBrowser={hydrateVersionExplorer}
    />
    <PageScript src={islandStarter} />
  </>
);
```

- The component has a file of its own, because the page's own file never goes to the
  browser ([Rules](../rules/rules.md)).
- Only this page's readers download the component and React. Every other page is unchanged.
- An island needs no framework. A function that uses the element that it's given is enough:

  ```ts
  export const showOneAtATime = browserFunction(import.meta, (island) => {
    const pictures = [...island.querySelectorAll('img')];
    // …
  });
  ```

  This site has both, in
  [src/page/example/](https://github.com/shorn/hardkopy/tree/main/website/doc/src/page/example).

## A file of any other kind in src/

Hardkopy publishes an image or a font that a page imports. It doesn't do that for a kind of
file that it doesn't know, because the file could just as well be source code. You say that it's
for publishing:

```tsx
import { publishAsIs } from 'hardkopy/build-library/publish-as-is';
import plan from './plan.dwg';

<a href={publishAsIs(plan)}>Download the plan</a>
```

- The published file is an exact copy. Its name gets a hash, so a browser can keep it for as long
  as it likes. If other websites link to the file, put it in `public/`, where it keeps its name.
- Once code has done this, any `.md` file can link to it by its path, as in
  `[the plan](./plan.dwg)`. If only markdown uses it, `publishAsIs(plan);` on a line of its own
  in the page's file is enough.
- Pass the import itself. The build reads the code to find out which files are published, so it
  doesn't find one that's passed from a list or from another variable.
- It only works in the build. An island gets the address as a prop.
- If nothing says what to do with the file, the build stops, and so does dev. The message has the
  lines to add.
- A Vite plugin of the site's own comes first. If it makes something of a `.yaml`, an import gives
  that, and there's nothing to publish.

## A file in public/

A file in `public/` is published as it is, under its own name. Code imports it, and gets
its address:

```tsx
import kopi from '#public/kopi.svg';

<img src={kopi} alt="A cup of kopi" />
```

- The address is the same on a page, in an island's props and in browser code, and it has
  the site's prefix. A file of any kind works, such as a `.json` that a script downloads.
- The site's `package.json` says what `#public/` is. `types` is for the editor and tsc,
  which need the generated types, and `default` is the file itself:

  ```json
  "imports": {
    "#src/*": "./src/*",
    "#public/*": {
      "types": "./out/public-sidecar/*.d.ts",
      "default": "./public/*"
    }
  }
  ```

- Markdown names the file by its path from the `.md` file, for an image and for a link:
  `![A cup of kopi](../../../public/kopi.svg)`. The build puts the address in. GitHub and an
  editor's preview can follow the same path.
- An address that's typed on a page, such as `/kopi.svg`, works too, and the build checks
  it.

## Separate type checks for build and browser code

With one `tsconfig.json`, nothing stops a page from using `document`, or browser code from
using `process`. A site can have each kind of code checked with only the types that it
should use. That's optional, and worth it for a site with functions that both the build and
the browser call: one that uses `process` passes the build, and breaks in a reader's browser.

- Build code gets node's types, and not the browser's.
- Browser code gets the browser's types, and not node's. A React component that hydrates
  belongs here, although the build renders it too, because its click handlers can use
  `document`.
- Functions that both call get neither. TypeScript then also has no types for `console`,
  `URL` and `setTimeout`, which both do have, so the site declares those that it wants.

Each kind has a file of settings, which says what belongs to it. `tsconfig.json` is the one
for build code, and refers to the others:

```jsonc
// tsconfig.json
{
  "extends": "./tsconfig.base.json",
  "compilerOptions": { "types": ["node"], "outDir": "out/type/build" },
  "include": ["src", "script", "vite.config.ts", "out/sidecar"],
  "exclude": ["src/**/*.browser.ts", "src/**/*.browser.tsx", "src/shared"],
  "references": [{ "path": "./tsconfig.browser.json" }, { "path": "./tsconfig.shared.json" }]
}

// tsconfig.browser.json
{
  "extends": "./tsconfig.base.json",
  "compilerOptions": {
    "types": [],
    "lib": ["ES2024", "DOM", "DOM.Iterable"],
    "outDir": "out/type/browser"
  },
  "include": ["src/**/*.browser.ts", "src/**/*.browser.tsx", "out/sidecar/**/*.css.ts"],
  "references": [{ "path": "./tsconfig.shared.json" }]
}

// tsconfig.shared.json
{
  "extends": "./tsconfig.base.json",
  "compilerOptions": { "types": [], "outDir": "out/type/shared" },
  "include": ["src/shared"]
}
```

- `tsconfig.base.json` has the settings that a site with one `tsconfig.json` has, but
  `"lib": ["ES2024"]`, and these in the place of `noEmit`:
  `"composite": true, "emitDeclarationOnly": true, "rootDir": "."`.
- The endings and folders here are only an example. Hardkopy doesn't look at them.
- `build()` checks all of them, because `tsconfig.json` has `references`. In an npm script,
  `tsc --noEmit` doesn't, and `tsc -b` does.
- This only changes what's checked. The site is built in the same way.

## A framework Hardkopy has never seen

An island's function can import any library, and only that island's readers download it. A
UI framework is the extreme case, and even that touches no Hardkopy code. For Solid:

- `Counter.tsx` — the Solid component
- `hydrate-counter.ts` — a `browserFunction` that calls Solid's own `hydrate` with the
  island's element
- the page — a `<FunctionRenderedIsland>`, with Solid's own render-to-string in
  `renderInBuild`. The frameworks test fixture does the same for Preact
- vite.config.ts — the bootstrap edit: scope the Solid plugin to this
  article's dir and exclude the dir from the React plugin. Framework
  compilers are bundler wiring; this is the one step that lives in the
  bootstrap, and the config file is where that scoping lives
  - the React exclusion buys one thing: without it, Fast Refresh claims those
    files can redraw themselves in place and then silently fails on a dev edit
  - so it is needed only where non-React code runs in a browser, never for a
    build-time-only file
- result: the Solid runtime, Counter and its css ship only on this article's
  page
