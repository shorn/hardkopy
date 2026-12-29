# Principles for the build-and-browser design

These are principles for designing fixes to the problems in
[approach-prompt.md](./approach-prompt.md). They came out of a conversation between the
author and an LLM on 2026-12-28.

- This isn't a plan, and no design has been chosen.
- This file is about what the author wants. What was found out about building it is in
  [solution-notes.md](./solution-notes.md), and it's for the design step. Leave it out of
  the sketching.
- [design-prompt.md](./design-prompt.md) lists what the author has settled on. The rest of this file is an
  LLM's record of the conversation.

## The principles

1. The build is the guarantee, and the developer's experience matters nearly as much. For each
   problem, ask what stops the build, and how the editor helps the developer of a site.
   - The build catches every mistake, also one that the editor shows. It runs in CI, where
     there's no editor, and a developer can miss what the editor shows. So a rule that only the
     editor checks isn't finished.
   - The editor is a big part of the developer's experience, and showing mistakes is only part of
     what it does. It also helps somebody write the code in the first place: it completes names
     and props, shows the documentation of what's under the cursor, goes to where a thing is
     defined, finds where it's used, and renames it everywhere.
   - The editor should show a mistake as early as it can. A check that only the build has is good
     enough only if the editor can't show the mistake.
   - Helping somebody write a site in their editor is where Hardkopy started, and it's easy
     to forget while working on the build.
   - [dx-principle.md](../build-structure/dx-principle.md) says the same about errors.
2. Make a mistake impossible before reporting it well. For example, `routeTo` could work in
   an island, and then nobody needs an error that says it doesn't.
   - That example didn't hold. It was built, and hid that Hardkopy replaced an import. Since 2026-12-29 an island gets
     addresses as props.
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
7. Use TypeScript's own types first. Where they can't do the job, look for another way to get
   the same help in the editor and the same check in the build, and don't give up on either.
   - A sidecar is the first thing to try then. It's the type file that Hardkopy writes for a
     `.md`, `.css` or image file, so that TypeScript knows about it. There may be other ways.
   - Types come first because one mistake then shows in both places: the build runs the site's own
     tsc. They're also always up to date, and anything generated is out of date until it's
     generated again.
   - This means simple types. If only a clever type can catch a mistake, a check in Hardkopy's
     build may be better, because Hardkopy writes the whole message there. The editor doesn't show
     that one, so decide it case by case.
8. Nothing happens by magic. If something happens on a page, the site's code says so, even if that
   means saying a thing twice. For example, a script is on a page because the site's code puts it
   there, and not because Hardkopy adds it when it sees an island.
   - The explicit version comes first, because a shortcut can always be built on top of it. It
     doesn't work the other way round: nobody can get back what a shortcut hides.
   - Hardkopy can supply shortcuts too. A shortcut only uses the explicit pieces, which a site can
     use as well. If it needs something private, the explicit pieces lack something.
9. Everything in a site's code is discoverable. A reader who sees a word that they don't know can click
   on it, and lands on something that explains it.
   - The value comes first, because that's the word that they don't know: `visible`, and not `on`.
   - What they land on has to be easy to read as well. A type that takes a TypeScript expert to read is a
     dead end too, even if it's correct.
   - It's tested in an editor, by clicking. What sounds as if it should work often doesn't: IDEA
     follows a string that's passed to a function, and not one in a TSX attribute.
   - This was added on 2026-12-29, after the design was built, because `on="visible"` failed it. Other parts
     may fail it too, and nobody has gone through them. [review.md](./review.md) has the one that's known.

## What's out of scope

- Hardkopy isn't a new React, Vue, Svelte or Solid. An island is a small, separate bit of behavior
  on a page that's otherwise finished, such as a menu or a search box.
  - Islands that share state, and routing in the browser, are out of scope. A site that needs those
    should use something else.
  - An island can still use one of those frameworks inside it.
- Ask of each idea whether a fairly simple website would need it. If not, leave it out.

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
  - That happens once the branch is merged and the author is happy with the code, and not before.
  - [interface-design-guide.md](/hardkopy/doc/code/interface-design-guide.md) is the likely
    place. It has a narrow case of this already: a reader of an option should be able to answer
    "why did it do that?" from its value alone.

## Four things that help a developer

- Names work everywhere, also on GitHub, in a pull request and in the docs. So they have to give
  the gist without any of the others.
- The editor's documentation popup gives the details, such as exactly when `pageScriptStart` is.
  Only somebody with an IDE sees it.
- The prose in the docs says why somebody would want a thing. If it has to explain what the code
  does, the names aren't good enough.
- An error message is often all that a developer reads when something breaks, and in CI it's all
  there is. It has to lead to the fix, as [dx-principle.md](../build-structure/dx-principle.md)
  says.
  - The more a design relies on types, the more of its messages are written by tsc. Hardkopy only
    decides the names of the types in them, and how simple the types are. A clever type can catch
    a mistake with a message that nobody can read.

## Mistakes in designing types

TypeScript gives the author of a type almost no say in the message that tsc shows when somebody
uses it wrongly. What the author does decide is the design of the type, and these mistakes in it
lead to messages that don't help:

- The type is too clever. It catches the mistake, and nobody can read the message.
- The type has a bad name. The name is in the message, and means nothing to whoever reads it.
- The error is in the wrong place, such as on the whole `<Island>` and not on the one wrong prop.
- The type allows too many shapes, with overloads or a big union. tsc can't tell which one was
  meant, and lists them all.

To find these, make the mistake on purpose and read what tsc says. If it isn't clear what to fix,
the type needs work, even if it's correct.

This is about all of Hardkopy's types, so it could go in
[interface-design-guide.md](/hardkopy/doc/code/interface-design-guide.md) later.

## Where a mistake can be caught

Roughly in the order that they happen:

1. The design makes the mistake impossible.
2. Types, in the editor and when the build runs tsc.
3. Lint.
4. Checks of what the site declares, before anything is rendered, such as two pages with one route.
5. Checks while a page is rendered, such as `routeTo` for something that isn't a page.
6. Checks of the finished pages, such as broken links. A site can add its own.
7. Tools that run on the built site, such as html-validate.
8. The browser, as an error in the console.

- An early check is close to the code that the developer typed. A late one knows more, and has to
  find its way back to that code. So for each mistake, look for the earliest place that can catch
  it reliably and explain it clearly.
- One mistake can be caught in two places: early for quick feedback, and later as the guarantee.
- The editor and dev can never be the only place that catches a mistake. They only show what
  somebody looks at, and nobody opens every file or visits every page, even on a small site. The
  build looks at everything.
  - Some mistakes only happen when a script runs in a browser, and a build doesn't run it. Those
    are a gap to make smaller, and not a reason to leave a check to dev.
- The browser is too late, and any place before it is better. But some mistakes get that far, and
  then a good message there still helps to find them. So improve it wherever that's easy, and
  doesn't take much code or maintenance.
  - With the dev server, that browser is the developer's own, and it isn't too late at all.

## Dev is the debug build, and preview is the release build

- Dev can give the browser more information than the published site has, to help find a mistake.
  A reader never pays for it, because it isn't published.
- Dev adds information, and never changes behavior. Otherwise a bug could show in only one of the
  two.
- Dev is never the only place that catches a mistake, for the reason given in the section above.
- Preview shows the site as a reader gets it, and adds nothing.

## How the work goes

1. Sketch the code of a site, as it might look with the design that the author hopes for. What
   counts is whether the code is readable, and not whether Hardkopy can do it.
2. Change the sketch until the author likes it. That can add features and ideas to it.
3. Work out a design for Hardkopy from the sketch.
4. Build it.

- Any step can turn up a real problem that changes an earlier one.
- For whoever does steps 3 and 4: a sketch shows intent, whether it's code, a name or an error message.
  "What's decided" in [design-prompt.md](./design-prompt.md) says what isn't open. If a design is simpler or better with something
  else than what's sketched, propose that to the author.
- A sketch isn't a requirement, and neither is a remark that the author makes about one. Working
  out what's possible too early turns small issues into requirements that nobody meant.
- While sketching, talk about how the code reads. Put anything about how hard it is to build in
  [solution-notes.md](./solution-notes.md), unless it makes the whole idea impossible.

## What the sketches say about islands, and what's open

- What declaring an island looks like. In the sketches:
  - What's inside the tags of `<Island>` is ordinary TSX. The build renders it, and everybody gets
    it, also without JavaScript.
  - `runInBrowser` is what the browser does with it. That's a function, and nothing about it is specific to
    React. `reactHydrates` keeps the HTML, and the HTML has to match. `reactReplaces` would throw it
    away, and then nothing has to match.
  - `startedBy` is the script that calls the function, and `on` is one of the events that the script
    knows. A site could write a script with events of its own.
  - `pageScriptStart` is when the script that `<PageScript>` puts on the page starts. The author has
    settled on that name. `onPageLoad` and `onDomReady` say something else than what makes the code
    run, and `start` doesn't say what starts.
  - [bug.md](../build-structure/bug.md) has the author's idea for saying when an island's
    function runs.
- How markdown names a file in `public/`. It has no imports. A path to the file in the repo would fit
  the rule for code, which is below, and is how markdown names an image beside it already.
- How a reader of the code sees which JavaScript a page loads. In the sketches, one rule answers it:
  whatever puts an island on a page puts the starter there too, with `<PageScript>`. The starter
  downloads each island's file when the island's event happens, and calls the function in it.
  - A function that goes to the browser is written as `browserFunction(import.meta, …)`. The
    `import.meta` says that this file is the one to download. React isn't an exception:
    `hydrate-picture-viewer.ts` has the function for the picture viewer.
  - The alternative was a list of scripts for each page, as `bundle.ts` is now. Then each island is
    named in two places, and the code for something far down a page is downloaded straight away.
- Whether something should list the files that a site has the build make, such as the index for the
  full search. In the sketch it's enough that a script imports the file, as it is for an image.

## What a cold reader made of the sketch

On 2026-12-28, an LLM that had seen nothing else read the menu, the two example pages and the layout,
without their comments.

- It got these right: what works without JavaScript, what runs where, what starts each island, who
  calls its function, and why the component is named twice for hydration. It said that knowing React
  and islands already helped a lot.
- It couldn't tell how a function gets from its file to the browser, or which pages download it. It
  was less sure of that than of anything else. The sketch has an answer now, and nobody has read that
  cold.
- It wondered whether `scrolledIntoView` starts an island that's on the screen already. That's `visible`
  now, which is the word that Astro and Vue use.
- It misread two names, which have been changed since. `run` seemed to run while the page renders, and
  is `runInBrowser` now. `runsInBrowser(…)` seemed to be a yes/no question, and is
  `browserFunction(…)` now.
- These names are still open:
  - `reactHydrates` reads like a statement or a yes/no question.

## What the sketch and the design both have to consider

- Code imports a file from `public/`, as in `import kopi from '#public/kopi.svg'`, and uses the address
  that the import gives. The author has settled on this.
  - The source only names things in the source repo. A typed `/kopi.svg` would have to turn into
    `/hardkopy/kopi.svg` without the code saying so, which is magic. This replaces the author's
    earlier wish to type `/kopi.svg`, which [bug.md](../build-structure/bug.md) has.
  - An import works the same on a page, in a list, in props and in browser code. A typed address is
    only text in most of those, so nothing can check it.
- A site without islands has no JavaScript at all. If one page of a site has an island, only that page
  gets JavaScript. So the starter isn't something that every page has to have, and Hardkopy never adds
  it by itself.
  - The doc site has it on every page, because its menu and its search box are islands. The author is
    fine with that there.
  - A page that has an island and not its starter is a mistake that the build should catch.
- A script sometimes needs something from the server later, and not when the page loads. A reader
  who never needs it doesn't download it.
  - It can be data, such as the index for a search of the full text. The sketch of the search box
    has that as an optional extra. The need matters here, and not the full search itself.
  - It can be more code. That's `import()` in plain JavaScript, and no sketch shows it.
- What's on the page without JavaScript can differ on purpose from what the browser makes of it. That's
  called progressive enhancement.
- An island doesn't have to be React.

## Where React hydration gets shown

- The author wants an example of React hydration in the finished work. The place for it is the starter
  example, which doesn't exist yet: a site that's bigger than hello-world, and smaller than the doc
  site. hello-world is too small for it.
- The picture viewer in `hydration/` stands in until there's a better idea for what to show.

## How to judge a sketch

- Write the code that a site's developer would want to write, before working out how to build
  it. Search on the doc site is a good example, because it's wanted, and it needs a lot of
  browser code, props and addresses.
  - The first sketch is in `website/doc/src/search/`, on the branch `build-and-browser`.
  - The menu of the doc site is in `website/doc/src/menu/`. It's a real use of an island without a
    framework: on a phone, a script adds a button that slides the links in and out. The author
    doesn't want React for it.
  - Two example pages have the same picture viewer, done in two ways, so that they can be compared.
    They're in `website/doc/src/page/example/`, and aren't part of the documentation, so the site
    doesn't list them.
    - `hydration/` is a React component that runs in both the build and the browser.
    - `enhancement/` has no framework. The page shows every picture, and a script replaces them with
      one at a time.
  - They use parts of Hardkopy that don't exist, so the doc site doesn't build on that branch.
    They're there to be read and changed. Their names, and what they leave out, aren't decisions.
- Open that code in IDEA. See what autocompletes, what the documentation popup says, where
  Ctrl+click leads, what a rename changes, and what's underlined after a mistake.
- For each mistake, ask what would stop the build as well.
- List the mistakes that somebody is likely to make, and write a message that would help with each.
  [error-message-sketch.md](./error-message-sketch.md) has some. They're sketches of intent, and not
  messages that a design has to produce.
- Write the section of the intro docs that would explain the code, and see how much of it has to
  say what the code does.
