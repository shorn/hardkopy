# What's wrong with Hardkopy, and what's left to do

This is the one place to find every list of bugs, unfinished work and ideas for
Hardkopy. Each list stays in its own file, and this file says what's in it.

- When you start a new list, add it here.
- Some of the lists are under `doc/ai/temp/`, which gets deleted one day. Before you
  delete a list, move what's still open in it to a file that stays, and change the
  link here.

## Design problem

- [The build has no structure](./ai/temp/shorn/doc-intro/unstructured-build.md):
  read this first, because it's behind a lot of the bugs.
  - [Plan](./ai/temp/shorn/build-structure/plan.md) is the accepted plan to fix it. All
    of it is built.
- [An error leads to the source](./ai/temp/shorn/error-location/plan.md) is an accepted
  plan: an error should give the file and line of a mistake. It's built.
- [Build code and browser code](./ai/temp/shorn/build-and-browser/design.md) is an accepted
  design for islands, and for the addresses of pages and of files in `public/`. It's built, but for
  the parts in [Hardkopy's todo](/hardkopy/doc/todo.md). Nobody has tried in IDEA how an
  import from `public/` behaves: the branch `try-imports-in-idea` is for that.

- [How a component brings its styles along](./ai/temp/shorn/component-style/problem.md): a page has to
  list the stylesheets of every component on it. Nobody has designed an answer yet.

## Bugs

- [Problems that the prototype found](./ai/temp/shorn/doc-for-people/problem.md):
  the biggest list, from the abandoned branch `doc-for-people`. The new structure of the
  build fixes some of them, and the top of the list says which. The others have to be
  tested again.
  - [Root causes](./ai/temp/shorn/doc-for-people/root-cause.md) groups them by
    cause. Most of the causes were never tested.
- [Bugs found while reworking the intro docs](./ai/temp/shorn/doc-intro/bug.md): the
  folder names `src`, `out` and `public` are fixed.
- [Bugs found while working on the build's structure](./ai/temp/shorn/build-structure/bug.md):
  the first four are fixed, and so are those that say "Fixed". The rest are open.
  - [One found with the example page](./ai/temp/shorn/build-structure/bug-example-page.md)
    is fixed.
- [Bugs found while working on file-kinds](./ai/temp/shorn/file-kind/bug.md): two, and neither is fixed.
- [Bugs found while making errors lead to the source](./ai/temp/shorn/error-location/bug.md):
  what an error still can't say, or doesn't notice.
- [Bugs found while building islands](./ai/temp/shorn/build-and-browser/bug.md): one, about
  working on Hardkopy itself.
- [What a review of islands found](./ai/temp/shorn/build-and-browser/review.md): what still
  breaks without a message, and smaller things. It says which are done or rejected.

## Work to do

- [Hardkopy's todo](/hardkopy/doc/todo.md): code cleanup, missing unit tests, and
  features that are still to be decided.
- [Deviations](./concept-model/deviations.md): where the code or the documentation isn't like the
  [technical concept model](./concept-model/readme.md) yet. "Next" marks what the author wants done the next
  time that somebody works on the code near it.
- [The limit on image kinds](./ai/temp/shorn/image-types/notes.md): why a page can only show four kinds of
  image from `src/`, and what to do about it.
- [Notes from reviewing the doc site](./ai/temp/shorn/doc-site-review/notes.md): some
  are done, and say so. Note 3 is about making the first "Hardkopy" on a page look
  special. A site can do that with a transform now, and the doc site doesn't yet.
- [Principles for islands](./ai/temp/shorn/build-and-browser/principles.md): some are about all
  of Hardkopy, and should move to a permanent doc once the branch is merged and the author
  is happy with it.
- [Consuming Hardkopy](/hardkopy/doc/consuming-hardkopy.md) hasn't been written. Note
  6 of the doc site review says what should go in it.

## Ideas that nobody has decided on

- [Vision](/website/doc/src/page/design/vision/vision.md): ideas for Hardkopy itself.
- [Later ideas](./ai/temp/shorn/github-pages/later-ideas.md): search on the doc site,
  and checking the addresses in browser code.
- [A site's own file-kinds](./ai/temp/shorn/file-kind/later-ideas.md): publishing every file of a kind, such as
  `.dwg`, or converting it first, such as `.puml` to `.svg`.
- [Code snippets in the intro docs](./ai/temp/shorn/code-snippet/ideas.md): tooltips that
  explain the code, and showing a snippet full screen on a phone. It needs a plan of its own.
- [Build tooling vision](/hardkopy/doc/code/build-tooling-vision.md): what a build
  should print.
- The feature survey compares Hardkopy with other frameworks. It's in the private kopi
  repo, at `website/kopi.cloud/doc/ai/temp/feature-survey.md`.

## Known limits and gaps

- [Limitations](/website/doc/src/page/intro/limitations.md) is the page of the doc site
  that tells people what Hardkopy doesn't do, on purpose or not yet.
- [Rough edges](/website/doc/src/page/design/design.md), at the end of the design
  overview: limits that were accepted on purpose.
- [What the tests don't notice](https://github.com/shorn/hardkopy/blob/doc-for-people/doc/maintain/what-tests-miss.md)
  is only on the branch `doc-for-people`, and describes the code on that branch.
- [What has not been tested](./ai/temp/shorn/dependency-approach/approach.md) about
  installing Hardkopy from git is a section of the dependency approach. It was
  written before Hardkopy had its own repo, so some of it has been tried since.

## The same thing in more than one list

Numbers are the ones in the prototype's list of problems.

- Hot reload when two servers run at once: 14, and "build binds a websocket port it
  never uses" in Hardkopy's todo.
- A `.html` file in `public/`: 11, and Hardkopy's todo.
- An image address typed by hand isn't checked: 44, and the design problem.
- A refused build has already deleted the last good site: 26, and the design problem.
- A relative link typed in TSX isn't checked: 45, and "a gap in today's link check" in
  the later ideas.
- Search on the doc site: the vision and the later ideas. The later ideas say that
  headings have ids, but on main they don't (16).
- An island's name is only text: the rough edges, and "Islands are not type-checked".
