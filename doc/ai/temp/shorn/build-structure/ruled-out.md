# what was ruled out, and why

These ideas came up while the author and an LLM worked out [plan.md](./plan.md) and
[transform.md](./transform.md). Most were the LLM's, and looked good at first. The author talked it out of
them, or a trial did.

Read this before designing anything, and again before each part is reviewed. If your design looks like one of
these, it's probably the same mistake. If you think that a reason here is wrong, tell the author before you
build on that.

## How the design went wrong

- **Letting a test shape the design.** Pages were going to be written one way for a site with transforms and
  another way for one without, only so that a before-and-after comparison stayed easy. The test has to fit the
  design. A build that works in two ways, depending on what a site uses, is a warning sign.
- **Building for the one example.** A function that only answered "is this link to another website?" was added
  for the new-tab icon. Try a design on several jobs that have little in common.
- **Adding a concept where a function would do.** A function takes and returns things that people know, so it's
  cheap. A concept has to be learned first, and spreads. Hardkopy should ship useful functions freely, and add
  a concept only when somebody is stuck on a real site.
- **Taking how it works today as a reason.** Highlighting code was left in the core because that's where it is.
- **Patching what's about to be replaced.** Adding SVG to today's fixed list of image kinds is one example.

## The model

- **A list of output files, and nothing more.** It's enough for writing files, and can't say what links to a
  page or which page uses an image. The model is made of the things in a site, and the list comes from it.
- **A model of the build's steps, like Gradle's tasks.** A few function calls are enough for the steps.
- **Making the model only after the pages are rendered.** Then a clash of addresses is found late, and a page
  can't use the addresses. They're all known earlier: on kopi.cloud, every image was known before the first
  page was rendered.
- **Using a file's name as its address.** A page's address is `/pricing`, and its file is `pricing.html`. The
  not-found page has a file and no address.
- **Letting sites see the model.** Neither the author nor an LLM can get it right the first time, and it can't
  be changed once sites use it.
- **Converting images as a step inside the build.** An image's address has a hash of its contents in it, and
  `tsc` has to find the file. So an asset pipeline runs before the build, and the build is given finished files.

## Routes

- **One page for each folder.** It was only there so that a markdown link could name a folder.
- **A markdown link that names a folder.** With `design.tsx` beside `design/goal.tsx`, `./design/` led to the
  goal page without a message. On GitHub it shows a list of files, and a link to the `.md` file shows the text.
- **Hardkopy working out a route from a name.** It isn't the convention that's wrong. A default that's easy to
  see and to override is fine, and is a function that a site calls. Something that happens because of a name,
  without being asked for, is not: Astro drops a page when its file name starts with `_`.
- **Finding a page's file from its route.** It saves one import, and `tsc` can no longer check that the page is
  there or has a title. A site can still do it for itself, in about ten lines.

## Addresses

- **Making a site list every link to another website.** Most are used once, and markdown can't use the names.
- **A constant for each outside address, and a list to register it in.** That's the same thing twice. One
  dictionary does both. It needs a file of its own, because `sitemap.tsx` imports the pages that use it.
- **Checking full addresses only for the domain that's being built for.** A broken one passes on test, and
  then stops the production build.
- **Comparing addresses as plain text.** A trial of that refused `/my%20logo.svg`, which works in a browser.
- **Working out addresses from a page's `<base>`.** It was built, and reached into the checks, the model and the
  transforms, for something that no site has. The build refuses a page that has one.
- **Checking inside a shadow root** (`<template shadowrootmode>`). It was built too. Its ids are its own, no link
  leads to them and no island starts there, so every check had to know about it, and no site has one. It's left
  out of the checks like any other `<template>`, and the docs say so.
- **A hint of its own for each problem**, beside what's wrong. It was a field that every check passed along, for
  one sentence about `externalUrls`. The message says it instead.
- **Finding addresses in HTML with regular expressions.** Today's check takes text in a script for a link.

## Transforms

- **Changing links in the component that renders markdown links.** It misses the ones in TSX and in the menu.
- **Giving a transform an untyped tree to search.** It works, and is unpleasant to write. TSX is typed.
- **Giving every transform the same bag of things, called `Context`.** Half of it only made sense for links.
- **A type with a kind for everything that a link can lead to.** It had seven kinds, and all of them were new to
  a reader. `URL` and the site's own page say enough.
- **Two transforms that depend on each other without needing to.** The icon looked for the `target` that the
  other one added, so the order mattered. Both can ask the same question about the link.
- **Priorities, or a way to ask to go first.** Nobody can tell the order by reading the list.
- **Transforms that run by default.** In many tools, adding one of your own turns the default ones off.
- **Noting something about an element in its `data`.** That's where hast has room for it, and what's in an island
  was kept there. A plugin that makes new elements drops it. An attribute stays.
- **A list of the attributes that React loses.** There were always more of them. An attribute that a callback left
  alone is the original one now, whatever React does with it.
- **Shipping other people's packages.** Each site chooses those, and deals with their upgrades. Shiki alone is
  about 15 packages, and every site gets it today.

## Names

- **Another name for `Sitemap`.** The name also belongs to the generated `sitemap.xml`, and to a page that some
  sites have, so a new one was considered. The author likes it because it does what a `sitemap.xml` does: one
  file that lists everything on the site. `canonicalBase` and the md-vocabulary keep their names too.
- **Accepting `shell` and `pack` beside the new names.** There would be two words for one thing, and a reader would
  have to find out that they're the same.

## Working with the author

- Don't ask the author to decide something that they've already settled in the docs, or that has only one
  sensible answer.
- A plan that the author can't read in one sitting is a bad plan. Pointing them at the part that matters
  doesn't fix it.
- Names matter to the author. They called `outside` amateurish, and `shell` and `pack` confusing.
- Show types and imports in an example, even when the compiler doesn't need them.
