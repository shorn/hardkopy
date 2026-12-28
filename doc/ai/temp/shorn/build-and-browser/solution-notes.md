# Solution notes for the build-and-browser design

These are findings and ideas about how Hardkopy could be built to meet
[principles.md](./principles.md). They're for the design step, which comes after the sketch of
the site's code.

- Nothing here is decided, and nothing here is a requirement.
- Don't use it to rule something out of a sketch.
- An LLM wrote it on 2026-12-28, and the author hasn't reviewed it.

## What could limit a design

- Some code runs in both the build and the browser. A React island is rendered by the build
  and hydrated in the browser, and a bundle's module is loaded by both. So a design that
  only has "build code" and "browser code" doesn't work.
- The build can't change an address inside a React island's HTML, because React expects to
  find the HTML as it was rendered. Whatever a developer writes there has to give the same
  address on both sides.
- An island's props can hold addresses. The not-found page of kopi.cloud passes the address
  of every page to its island. So a fix for props and a fix for addresses meet.

## Separate type checks for build and browser code

A site has one `tsconfig.json` for everything, so `document` is no error in a page, and
Node's types are there in an island. The author thinks that's plainly wrong, and that it
only went unnoticed because the sites have so little browser code. Search on the doc site
would change that.

The author would like this from the design of the islands, if it fits without taking that over.
[design-prompt.md](./design-prompt.md) says how far to go.

- One idea for it:
  - With one `tsconfig.json`, the build could run tsc twice, with settings that it works out
    from that file: one for the browser code, and one for the rest. The editor can't show
    those mistakes, because it only knows the one file.
  - A site that wants them in the editor adds a `tsconfig.json` for its browser code. A
    bundle that needs something else, such as a web worker, can have its own.
  - The settings for the build and for the browser both extend a shared one. If the browser's
    extended the build's, it would first have to take Node's types out again.
- Separate dependencies for each bundle aren't part of this. npm workspaces do that already.
  Hardkopy gets in the way of it today: `hardkopy/internal/entries.ts` refuses a bundle from
  outside the site's root, and number 56 in [problem.md](../doc-for-people/problem.md) is
  about bundles from npm packages.

## What was tried

These were tried with tsc 6.0.3 on a few throwaway files, and not with Hardkopy, Vite or an
editor.

- A page imports its bundle, and the bundle imports the browser code. So a check of the page
  without the DOM's types also checks the browser code, and fails there on `document`. It
  fails the same way with `import type`.
  - This is only so with one project. With TypeScript's project references, the page is checked against the
    types of the browser code, and the check passes. [design.md](./design.md) has what was tried.
- A check that starts from the bundle's file finds all of its browser code by itself, because
  tsc follows the imports.
- If a package's `exports` has `null` for the `browser` condition, and the `tsconfig.json` has
  that condition in `customConditions`, tsc refuses an import of it. That could keep
  `build-library/` out of browser code.
- `tsc -p` on a `tsconfig.json` that has no files, and only `references` to others, checks
  nothing and succeeds. `hardkopy/internal/check-types.ts` runs tsc like that, so a site that splits its
  settings in this common way would publish its type errors.
- A sidecar can type a file in `public/`. The site's `package.json` maps `#public/*` to the
  sidecars for the `types` condition, and to `public/` otherwise. A misspelt name is then an
  error. Without the `types` condition, tsc doesn't find the sidecar.
  - The import could give the finished address, with the folder that the site is published in.
    It would be the same on both sides, so it would suit a React island too.
  - Markdown has no imports, so it needs another answer.
- A sidecar can stand in for browser code in the same way, and then the check without the
  DOM's types passes, and still finds a wrong prop. That sidecar was written by hand. Hardkopy
  would have to work it out from the site's TypeScript, which it does for no other sidecar.

## Easy improvements to errors in the browser

These come from reading `hardkopy/browser/activate.ts`, and none was tried.

- When an island's function throws, the console says `[islands] activation failed for "Search"`.
  That has the island's name, and not the file of its function, and "activation" is Hardkopy's own
  word. It could say what happened in plain words.
- An error in an `async` function of an island isn't caught there, so the message doesn't name the
  island.
- Hardkopy doesn't turn on Vite's source maps for the scripts that it builds, so an error on a
  published site points into minified code. A site can set `build.sourcemap` in its
  `vite.config.ts`, and whether that works with Hardkopy wasn't tried.

## Information that dev could add

These are ideas, and none was tried.

- An island's error could name the file of its function, and the place in the source that uses the
  island.
- An element could say which component or `.md` file it came from. Hardkopy knows that already, for
  the errors of a build (`hardkopy/internal/written.ts`).
  - Extra attributes inside a React island's HTML could cause a hydration error that only happens
    in dev, which would be a change in behavior.
- Dev could warn about what's probably a mistake, such as an island whose function does nothing
  because it didn't find its `<input>`.

## A file that's made from the finished pages

- The sketch has an index of the full text, which a script downloads. The index is made from the
  finished pages, and those load the script, which has the address of the index in it. So the
  address has to be known before the contents. A name with a hash of the contents in it, as an
  image has, wouldn't work there.

## How the build finds the file of a function

- `runInBrowser={setUpSearch}` gives the build a function in memory, and it has to know which file the
  function is in to make a script from it. A function doesn't say that.
- Today `bundle.ts` answers it, with `bundle(import.meta, …)`. The browser finds the right function by
  the name of the island.
- In the sketch the function says it, with `browserFunction(import.meta, …)`. This was tried with
  stand-ins for Hardkopy, and with esbuild in place of Vite. The build wrote the address of each
  function's file on its island, and a small starter imported the file when the event happened.
  - Opening the page with the picture viewer downloaded about 5 KB of scripts. React, in a file of
    192 KB before compression, only came once the viewer was on the screen.
  - The stand-in put the path of the file in place of `import.meta`, before the pages were bundled for
    Node. Vite gives a page's `import.meta.url` as a file on the disk, as `bundle()` uses today.
- The starter has to arrive before it can ask for an island's file. So a menu that starts at once
  starts later than if its code were in the page's first script. A `<link rel="modulepreload">` for
  those files may fix that, and wasn't tried.
- A file with two functions in it needs a way to tell them apart. The stand-in called every
  one that it found.

## Finding a hydration mismatch without a browser

This is an idea, and wasn't tried.

- An island that hydrates names its component twice: in the HTML inside the tags, and in
  `reactHydrates(…)`. If the two differ, or their props do, React complains in the browser.
- The build has both. It could render the component of `reactHydrates` with the island's `props`, and
  compare that with the HTML inside the tags. That's one more render in Node, and it could stop the
  build with a message that names the island.
- It wouldn't find a component that renders something else in a browser than in Node, such as the
  current time. Only loading the page finds that.
- The check belongs to `reactHydrates`, because `Island` knows nothing about React.

## Diagrams aren't part of this

- The author wants the site's diagrams to be SVGs that are made on the server side, and published as
  files. PlantUML or Mermaid can make them, and it doesn't matter which. A diagram that a browser
  script draws was sketched, and taken out again.
- PlantUML needs Java, so a site would probably run it in a Docker container. Mermaid 13.0.0 renders in
  Node without a browser. Its own command, `mermaid render d.mmd --format svg`, made an SVG of a small
  flowchart, and nothing else was tried.

## Open questions for the design

- For the separate type checks: how a page refers to its browser code without tsc checking
  that code as part of the page.
- [island-type-checking.md](/hardkopy/doc/island-type-checking.md) has a possible fix for checking
  an island's name and props.
- Whether Ctrl+click can lead from an import to the real file in IDEA. Today it opens the
  sidecar. The branch `doc-for-people` fixed that with a source map in each sidecar, and only
  tested it with tsserver, which VS Code uses.

## For later: a build step that loads the pages

This is the author's idea, put aside so that it doesn't take over this design. Nothing was tried.

- The build renders every page, and never runs the browser code of an island. So a function that
  throws when the page loads passes the build, and only fails in a browser.
- A step after the build could load each finished page as a browser does, and stop the build if a
  script throws or logs an error.
- It would only cover loading the page, and stop there on purpose. That's little work for most of
  the benefit, and it suits the fairly simple sites that Hardkopy is for.
  - What happens after a click or some typing is for a site's own tests, with a tool such as
    Playwright.
  - A site with so much functionality that it really needs those tests has probably outgrown
    Hardkopy, and a proper React single-page app may suit it better.
- It would also find HTML that doesn't match what React renders when it hydrates, because React reports
  that when it takes over. An island that only starts when it's scrolled into view would have to be
  started by the check.
- It has to be quick, because it's part of the build. So the author doubts that it should be a whole
  Chromium. A simulated browser is smaller, and can differ from a real one.
- To decide then: whether it's part of Hardkopy at all, or something that a site with a more complicated
  build adds itself.
