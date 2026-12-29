# Design: build code and browser code

This answers [design-prompt.md](./design-prompt.md). An LLM wrote it on 2026-12-28. The author has settled the
decisions at the end, and has skimmed the rest and thinks that it looks okay.

It was built later on the same day, all but `builtFile`. The code and
[model.md](/website/doc/src/page/design/model/model.md) say how it is now. This says what was considered, and "What was
tried" is about a throwaway prototype from before that. These parts turned out differently:

- The doc site's menu is a popover and needs no script. So the search box is the island on every page.
- `createIslandStarter` and `islandEvents` are in `hardkopy/browser/create-island-starter`, and not in the file of
  `islandStarter`. Otherwise a site with its own starter would publish both.
- The two messages that the prototype got wrong are right now: browser code that uses something else from a page's
  file, and `routeTo` called while a file loads.

## The design

The sketches can be built nearly as they are, so the design keeps them. The menu and both picture viewers
ran without a changed line, in a build and in dev.

- `browserFunction(import.meta, …)` says that a function runs in the browser. `import.meta` says which file it's
  in, and Hardkopy looks up the name that the file exports it by. A file can have several of them.
- Each file with a browser function in it becomes a script of its own. `<Island>` writes the script's address
  and the function's name on the island's element.
- `<PageScript src={islandStarter} />` puts the starter on the page. The starter waits for each island's event,
  downloads that island's script, and calls the function. The build stops if a page has an island and not
  its starter.
- An import of a file in `public/` gives the file's address on the finished site. That's the same text on a
  page, in props, in a React component and in browser code.
- A page's file never goes to the browser, and browser code can't import one. It gets a page's address as a prop.
- `bundle()` goes. An island doesn't need it any more, and a stylesheet is imported and listed.

## Where the site's code differs from the sketches

A page or the site lists its stylesheets, because `bundle.ts` was also the place for those:

```tsx
import exampleCss from './example.css';

export const stylesheets = [exampleCss];
```

- The site's own go in the sitemap, as `stylesheets: [globalCss]`, and `bundle.ts` is deleted. The layout still
  gets their addresses in `assets.stylesheets`. `assets.scripts` is gone, because `<PageScript>` does that.
- Browser code can still import a stylesheet of its own. It arrives with the script, so it's for what only
  the script puts on the page.

A file that the build makes, such as the index for the full search, is declared as in the sketch, with
`import.meta` added:

```ts
export const fullSearchIndex = builtFile(
  import.meta,
  'full-search-index.json',
  (pages: readonly FinishedPage<Metadata>[]) => pages.map(…),
);
```

- `set-up-search.ts` stays as it's sketched. It imports `fullSearchIndex`, and `load()` downloads the file.
- The build calls the function once every page is rendered, and writes the result to `out/site/`. Nothing
  generated is in a source folder. `public/` is only for files that somebody puts there by hand.
- The browser gets the address of the file and nothing else of this module, as with a page's file. That's what the
  `import.meta` is for. So a `builtFile` is declared in a file of its own.
- In dev, the file is made when a browser asks for it, and that renders every page.
- Its name has no hash of its contents, because the scripts have the address before the pages are finished. So
  a browser can keep using an old one for a while after a deploy. How long is up to the site's host.
- The `text` of a page has to be that of its own body, without the layout. In the prototype it had the menu
  in it, so a search for "limitations" found every page.
- The author wants this in the design. It only needs building along with the full search, because the search box
  works without it.

A script downloads more code later with a plain `await import('./later.ts')`.

A site that wants an event of its own writes a starter, which no sketch showed:

```ts
export const siteStarter = createIslandStarter(import.meta, {
  ...islandEvents,
  /** The reader clicked in the island. */
  clicked: (island, start) => island.addEventListener('click', start, { once: true }),
});
```

- `startedBy={siteStarter}` then makes `on="clicked"` valid, and completes it in the editor. That's why
  `startedBy` stays: without it, nothing could check `on`.

The two React functions have other names, because `reactHydrates` reads like a yes/no question:

```ts
export const hydratePictureViewer = browserFunction(import.meta, hydrateWithReact(PictureViewer));
```

- `replaceWithReact` is the other one. It throws away the HTML in the island, and renders the component there.
- Both are helpers. What `browserFunction` takes is an ordinary function that gets the island's element and its
  props, so a site can use plain JavaScript, another framework, or React's own functions there.
- `replaceWithReact` is only a shortcut for `createRoot(island).render(…)`.
- Changed on 2026-12-29: `hydrateWithReact` is only a shortcut for `hydrateRoot` now. Before, it also told the build
  about the component, and the page didn't show that. An island that hydrates is written like this now, and `html` is
  gone:

  ```tsx
  <FunctionRenderedIsland
    startedBy={islandStarter}
    on={visible}
    props={{ startAt: 0 }}
    renderInBuild={renderWithReact(PictureViewer)}
    runInBrowser={hydratePictureViewer}
  />
  ```

  - `renderInBuild` makes the HTML when the site is built. The author chose the names, and wanted a separate kind of
    island, so that the ordinary one stays simple.
  - It isn't about hydration. A library can draw a chart in the build, and a script can add to that in the browser.
  - The types refuse a hydrating function in an ordinary `<Island>`.

The site's `package.json` gets one more import, for `#public/*`.

## The problems in approach-prompt.md

- "You can't tell which code runs in the build and which runs in the browser." Browser code is what's
  inside `browserFunction(…)`, and what that uses. Everything else runs in the build. A React component that
  hydrates runs in both, and is named in both places.
  - The build also loads the file of a browser function, to find the function. So code outside the function
    can't use `document`, and the build stops if it does.
- "You can't tell when an island's browser code runs." `on` says it, and `startedBy` says what makes it happen.
- "A page and its browser code are only joined by a name typed in both places, and nothing checks the
  props." The page imports the function. Ctrl+click and rename follow the import, and tsc checks the props.
- "You have to type a file's address on the finished site." You import the file from where it is in the project.
  An address that's typed on a page still works, and is still checked.
- "Broken addresses are caught on pages, but not in browser code or props." An address that comes from an
  import or `routeTo` is right everywhere. One that somebody types into browser code or props still isn't
  checked.

## What catches a mistake

| Mistake | Editor | Build |
| --- | --- | --- |
| misspelt event, prop, or file in `public/` | underlined | tsc |
| props left out | underlines `<Island>`, "Property 'props' is missing" | tsc |
| a plain function or React component given to an island | underlined, but the message doesn't say to write `browserFunction` | tsc |
| `import.meta` left out | underlined, "Expected 2 arguments, but got 1" | tsc |
| an island without its starter | nothing | names the page and line |
| a hydrating function in an ordinary `<Island>` | underlined | tsc |
| an island whose two functions take different props | underlined | tsc |
| an island whose two functions use different components with the same props | nothing | nothing. React says it in the browser's console |
| browser code imports `node:fs` or `hardkopy/build-library` | nothing | names the file and the import |
| browser code uses something else from a page's file, such as its `metadata` | nothing | names the file and line, but wrongly says that the page doesn't export it. Hardkopy needs a message of its own here |
| browser code links to a file that isn't in the sitemap | nothing | names the file |
| a page uses `document` while it renders | only with separate type checks | names the page and line |
| browser code uses `document` outside the function | nothing | names the file and line |
| markdown names a file that isn't in `public/` | not tried in IDEA | names the file, and for a link the line |

A new file in `public/` is an error in the editor until its type is generated, as a new `.md` file is today. The
prepare script makes the type, and the dev server has to do so as well.

These get through both:

- An address that's typed as text in browser code or in props.
- Browser code that uses a global of node's, such as `process`. Separate type checks catch it.
- A function that throws when it runs. The console names the function, says that its island didn't
  start, and has the error. That includes an `async` function.
- A component that renders something else in a browser than in the build, such as the current time.
- A stylesheet that a page's component imports and nobody lists. The page is unstyled. That's so today
  as well.

## routeTo

**Changed on 2026-12-29, and the author agreed.** `routeTo` only works in the build, and it's in
`hardkopy/build-library/route` again. A page passes an address to its island as a prop. An address is data that the
build makes and the browser needs, and a prop is how such data gets there. What follows is how it was before.

- It's imported from `hardkopy/anywhere/route` everywhere, and gives the same address in all three kinds of code.
- It's one function with one body, and the author has decided that. Hardkopy puts the page's address on the `src`
  that the page exports, in the build and in what the browser gets. `routeTo(src)` returns that address.
  - Rejected: another version for the browser under the same name, because nothing in the code would say which one runs.
  - Rejected: a function for each place. A component that runs in both needs one that works in both, and that one
    then works everywhere.
- Nothing of the page is sent. In the prototype, the script of the picture viewer had
  `/hardkopy/intro/limitations` in it, and none of that page's text.
- The rule has a price: an island's component can't be in the page's own file. The build stops if it is.
- It can't be called while a module loads, only inside a function. The build stops if it is, because the pages
  have no addresses yet. In the prototype, the message wrongly said that the file isn't a page.

## Markdown

- Markdown names the file by its path from the `.md` file, as it does for an image beside it:
  `![A cup of kopi](../../../public/kopi.svg)`. A link works the same.
- The build puts the address in, and stops if there's no such file.
- GitHub and an editor's preview read the same path. The dots are ugly, and `..` is already allowed in markdown.
- It should be rare. A picture that sits beside the page is still `./bean.svg`.
- Rejected: an alias, such as `/public/kopi.svg`. Only Hardkopy would understand it, and GitHub reads a path like
  that from the top of the repo.

## Separate type checks

A site can choose to have its code checked in three groups, each with only the types that it should use. The islands
don't need anything for it, because TypeScript's project references do it.

- Build code gets node's types, and not the browser's. So `document` is an error in a page.
- Browser code gets the browser's types, and not node's. A React component that hydrates belongs here, although the
  build renders it too. Its click handlers and effects only run in the browser, and may use `document`. If it uses
  `document` while it renders, the build stops.
- Functions that both sides call, such as `textIn` in `searchable-page.ts`, get neither.
  - This is the best reason to split, because such a function is easy to write so that it works in one place and
    breaks in the other. One that uses `process` passes the build, and only breaks in a reader's browser.
  - It's strict. TypeScript has no types there for `console`, `URL` and `setTimeout` either, which both places do
    have. A site has to declare the ones that it wants.

How a site does it, and what follows from it:

- Each group is a `tsconfig` of its own, and says which files are in it. `tsconfig.json` is the one for build code,
  and refers to the others. Each can have other compiler options as well.
- tsc checks a page against the types of `setUpMenu`, and not its code. A wrong prop is still found.
- The editor shows the same mistakes, because it reads the same files.
- Browser code can't import a page then, because the page would import the browser code and the other way round.
  Such a site calls `routeTo` in the page, and passes the address as a prop.
- Hardkopy has to run `tsc -b` for such a site. Today's `tsc -p` only checks what `tsconfig.json` itself lists, and
  misses the mistakes in browser code.
- It only changes what's checked. Vite builds the site in the same way.

A simple site keeps its one `tsconfig.json`, and nothing changes for it. The docs should recommend the split to
anybody who writes functions that run in both.

This corrects [solution-notes.md](./solution-notes.md), which says that a check of a page has to check the
browser code too. That's only so without project references.

## Two versions of React

- I think the deeper problem is that Hardkopy decides for the whole site what an import means. The site's code
  should. A setting that was meant for Hardkopy's own imports of React changes everybody's.
- The design doesn't have it. The setting goes, and only Hardkopy's own files are sent to the site's
  React. Every other import finds what's installed for the file that it's in.
  - In the prototype, one page ran React 18 and another React 19. An island also came from a package outside
    the site's folder, with a dependency of its own.
- What pages still share is the build: one `vite.config.ts`, and one React that renders all of them. An
  island for React 18 can replace its HTML, but `renderWithReact` renders with the site's React. To hydrate, it
  needs a `renderInBuild` of its own, as Preact does.

## What happens to today's islands

The old way goes, all of it: `bundle()`, the `bundle` field, `Island`'s `name`, `reactIsland`, `reactActivate`
and `activate`. Keeping both would leave two answers to "what runs in the browser".

- The doc site has two bundles. One only has a stylesheet, and the other is the button on `/example`. Both
  were changed in the prototype. The text of the example page and about ten design docs say "bundle", and
  need rewriting. That's more work than the code.
- Hardkopy's fixtures: 17 of the 50 have a bundle, and 7 of those only for a stylesheet. The fixtures for a
  duplicate island name and for an island that no bundle has go away, because those mistakes can't be made any
  more.
- kopi.cloud has two islands, the menu and "Did you mean", and two packs. Both packs go, and so do the cast and the
  two `satisfies` that `hardkopy/doc/island-type-checking.md`, which is gone now, complained about.
  - It pins an older Hardkopy, so nothing breaks until it's upgraded. It then also meets every other change
    since, such as pack to bundle and shell to layout.
- Another framework, such as Preact, makes its HTML in `renderInBuild`, and its function hydrates it.

## What was tried

The prototype was a copy of Hardkopy with about 400 lines added and 230 taken out. It ran with node 26.15.1,
Vite 8.0.16 and 8.1.7, and tsc 6.0.3, and its pages were opened in Chromium. It had shortcuts, and
Hardkopy's own tests weren't run on it.

These worked, in a build and in dev:

- Every island of the sketches, the button on `/example`, an event of the site's own, and a Preact island.
- A script that's only downloaded once its island is on the screen. A script that downloads code, a
  stylesheet and data later.
- `routeTo` with one body, on the doc site: in pages, and in a component that runs in both. In a function that
  only runs in the browser, an earlier version was tried. It read the address in the same way, and followed a
  changed route in dev.
- `builtFile`, for the search box of the sketches. The index was only downloaded after a click on the button, and
  none of the function that makes it was in the script.
- React 18 and 19 on two pages, with Hardkopy installed as a package. The doc site ran with Hardkopy linked,
  which is the case that the setting was for.

These worked in a build:

- A page without an island had no script.
- Every mistake in the table stopped it.

Separate type checks worked with tsc and tsserver on a small site. Hardkopy's build wasn't changed to run them.

Two things turned up that whoever builds this has to know:

- Vite throws away what an entry exports, so by default the starter finds no function. The option
  `preserveEntrySignatures: 'strict'` stops that.
- The generated types for `public/` work if the import in `package.json` ends in `.d.ts`, as in
  `"types": "./out/public-sidecar/*.d.ts"`. Then `.json` files and files without an extension work as well.

Not tried, so only believed:

- IDEA. tsserver completes the names, and Ctrl+click opens the picture if the generated file has a
  source map. The branch `try-imports-in-idea` is for finding out about IDEA, and the
  author has put that off.
- kopi.cloud, because its pictures are in a store that this session can't reach.
- Browsers other than Chromium.

## For later

- A site should be able to preload the scripts that Hardkopy builds, with a `<link>` that it writes itself. It needs
  their addresses for that, and has no way to get them yet. Hardkopy never preloads anything by itself.
  - A file in `public/` doesn't have to wait for this, because importing it gives its address.

## Decisions for the author

1. Decided: `bundle()` goes completely, even if that's more work. Pages and the site list their stylesheets, as
   above.
2. Decided: preload isn't part of this design. It's under "For later".
3. Decided: a page's own file never goes to the browser, so an island's component can't be in it. The component
   can share a file with other components.
4. Decided: markdown names a file in `public/` by its relative path.
5. Decided: a site can choose separate type checks, in the three groups above, and the docs recommend them for
   functions that run in both.
6. Decided: `reactHydrates` is called `hydrateWithReact`, and `reactReplaces` is called `replaceWithReact`.
