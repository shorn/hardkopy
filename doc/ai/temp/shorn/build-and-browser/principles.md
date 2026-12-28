# Principles for the build-and-browser design

These are principles for designing fixes to the problems in
[approach-prompt.md](./approach-prompt.md). They came out of a conversation between the
author and an LLM on 2026-12-28.

- This isn't a plan, and no design has been chosen.
- The author agreed with the seven principles. They haven't reviewed the rest of this file.

## The principles

1. Design for the editor first. For each problem, ask what the developer of a site sees
   while typing. The build catches only what the editor can't show.
   - Helping somebody write a site in their editor is where Hardkopy started, and it's easy
     to forget while working on the build.
   - [dx-principle.md](../build-structure/dx-principle.md) says the same about errors.
2. Make a mistake impossible before reporting it well. For example, `routeTo` could work in
   an island, and then nobody needs an error that says it doesn't.
3. Refer to a thing by importing it, and not by typing its name. An import is what gives
   autocomplete, an underlined mistake and Ctrl+click.
   - Today an island's name, its props and the address of a file in `public/` are typed as
     strings or plain data. [rules.md](/website/doc/src/page/design/rules/rules.md) already
     says that "references are never strings", and that nothing enforces it.
4. The code says explicitly where and when it runs. A developer can tell what's static and
   what runs in the browser by reading the site's code, without the docs or Hardkopy's source.
   - Hardkopy never works it out from a folder or a file name, and doesn't make a site use
     either. It can check the separation by following the imports from what the site declares.
   - Routes work like this already: a site gives each page its route, and Hardkopy doesn't take
     it from the page's file.
5. A simple site stays simple. It has one `package.json` and one `tsconfig.json`, also when
   it has a few islands. Anything more is there for a site that wants it.
6. Design the fixes together, because they limit each other. They can be built one at a
   time.
7. Use plain TypeScript types wherever TypeScript can see the thing. Where it can't,
   generate a sidecar, which is the type file that Hardkopy writes for a `.md`, `.css` or
   image file.
   - Plain types are always up to date. A sidecar is out of date until it's generated again.

## The wider principle behind number 4

Types make a developer say what happens, and names make it readable. Code that has both
documents itself: a reader can tell what it does without the docs or the source of what it
calls.

- It needs both, because types only check that something was said.
  `bundle(import.meta, { LoadedFiles: listLoadedFiles })` is fully typed, and nothing in it says
  that the function runs in the browser, or when.
- It doesn't go stale as a comment does, because the build uses what the code says.
- For everything that a reader needs to know, ask two questions of a design:
  - Do the types stop a developer from leaving it out?
  - Does the word that they have to write tell a reader what it means?
- For an island, a reader needs to know where its code runs, when, which part of the page it
  belongs to, and which props it gets.
- The author sees this as a core principle for all of Hardkopy, and maybe for other code too.
  This design is where it gets applied on purpose for the first time. If it works out here, it
  belongs in the permanent docs.
  - [interface-design-guide.md](/hardkopy/doc/code/interface-design-guide.md) is the likely
    place. It has a narrow case of this already: a reader of an option should be able to answer
    "why did it do that?" from its value alone.

## What limits the design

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

- The direction so far:
  - With one `tsconfig.json`, the build could run tsc twice, with settings that it works out
    from that file: one for the browser code, and one for the rest. The editor can't show
    those mistakes, because it only knows the one file.
  - A site that wants them in the editor adds a `tsconfig.json` for its browser code. A
    bundle that needs something else, such as a web worker, can have its own.
  - The settings for the build and for the browser both extend a shared one. If the browser's
    extended the build's, it would first have to take Node's types out again.
- Separate dependencies for each bundle aren't part of this. npm workspaces do that already.
  The design only mustn't rule them out. Today `hardkopy/internal/entries.ts` refuses a bundle from
  outside the site's root, and number 56 in [problem.md](../doc-for-people/problem.md) is
  about bundles from npm packages.

## What was tried

These were tried with tsc 6.0.3 on a few throwaway files, and not with Hardkopy, Vite or an
editor.

- A page imports its bundle, and the bundle imports the browser code. So a check of the page
  without the DOM's types also checks the browser code, and fails there on `document`. It
  fails the same way with `import type`.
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

## Still open

- What declaring an island looks like. Most of the other questions depend on it.
  - [bug.md](../build-structure/bug.md) has the author's idea for saying when an island's
    function runs, and
    [island-type-checking.md](/hardkopy/doc/island-type-checking.md) has a possible fix for
    the name and the props.
- How a page refers to its bundle without tsc checking the browser code as part of the page.
- How a developer writes the address of a file in `public/`. The author has said that they want
  to write `/kopi.svg`, and have Hardkopy add the folder. An import from `#public/` is the
  other candidate.
- Whether Ctrl+click can lead from an import to the real file in IDEA. Today it opens the
  sidecar. The branch `doc-for-people` fixed that with a source map in each sidecar, and only
  tested it with tsserver, which VS Code uses.

## How the work goes

1. Sketch the code of a site, as it might look with the design that the author hopes for. What
   counts is whether the code is readable, and not whether Hardkopy can do it.
2. Change the sketch until the author likes it. That can add features and ideas to it.
3. Work out a design for Hardkopy from the sketch.
4. Build it.

- Any step can turn up a real problem that changes an earlier one.
- A sketch isn't a requirement, and neither is a remark that the author makes about one. Working
  out what's possible too early turns small issues into requirements that nobody meant.

## A way to judge a design

- Write the code that a site's developer would want to write, before working out how to build
  it. Search on the doc site is a good example, because it's wanted, and it needs a lot of
  browser code, props and addresses.
  - A first draft of that code is in `website/doc/src/search/`, on the branch
    `build-and-browser`. It uses parts of Hardkopy that don't exist, so the doc site doesn't
    build on that branch. The draft is there to be read and changed. Its names, and what it
    leaves out, aren't decisions.
- Open that code in IDEA. See what autocompletes, what's underlined after a mistake, and where
  Ctrl+click leads.
