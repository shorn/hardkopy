# What's wrong with Hardkopy, and what's left to do

This is the one place to find every list of bugs, unfinished work and ideas for
Hardkopy. Each list stays in its own file, and this file says what's in it.

- When you start a new list, add it here.
- Some of the lists are under `doc/ai/temp/`, which gets deleted one day. Before you
  delete a list, move what's still open in it to a file that stays, and change the
  link here.

## Design problem

- [The build has no structure](./ai/temp/shorn/doc-intro/unstructured-build.md):
  read this first, because it's behind a lot of the bugs. It's why every page needs
  a folder of its own, for example.

## Bugs

- [Problems that the prototype found](./ai/temp/shorn/doc-for-people/problem.md):
  the biggest list, from the abandoned branch `doc-for-people`. None of its fixes
  are on main.
  - [Root causes](./ai/temp/shorn/doc-for-people/root-cause.md) groups them by
    cause. Most of the causes were never tested.
- [Bugs found while reworking the intro docs](./ai/temp/shorn/doc-intro/bug.md): a
  site can't use two versions of React, and the folder names `src`, `out` and
  `public` are fixed.

## Work to do

- [Hardkopy's todo](/hardkopy/doc/todo.md): code cleanup, missing unit tests, and
  features that are still to be decided.
  - [Islands are not type-checked](/hardkopy/doc/island-type-checking.md) is one of
    them, with a possible fix.
- [Notes from reviewing the doc site](./ai/temp/shorn/doc-site-review/notes.md): some
  are done, and say so. Note 3 is the idea that a site's own functions change its
  pages during the build, such as making the first "Hardkopy" on a page look special.
- [Consuming Hardkopy](/hardkopy/doc/consuming-hardkopy.md) hasn't been written. Note
  6 of the doc site review says what should go in it.

## Ideas that nobody has decided on

- [Vision](/website/doc/src/page/design/vision/vision.md): ideas for Hardkopy itself.
- [Later ideas](./ai/temp/shorn/github-pages/later-ideas.md): search on the doc site,
  and checking the addresses in browser code.
- [Build tooling vision](/hardkopy/doc/code/build-tooling-vision.md): what a build
  should print.
- The feature survey compares Hardkopy with other frameworks. It's in the private kopi
  repo, at `website/kopi.cloud/doc/ai/temp/feature-survey.md`.

## Known limits and gaps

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
