# Design problem: the build has no structure

Hardkopy's build has no structure of its own. Each step finds out what it needs
about the site, uses it, and throws it away. So anything new that needs to know
about the site, such as a check, is hard to write, and it isn't obvious where it
belongs. Build safety is the main thing Hardkopy is for, so this is a problem with
its foundations.

This file describes the problem, and which way the author wants things to go. It
doesn't say how to fix it. That's still to be worked out.

## Effects

Fixing one of these by itself adds one more hack, and leaves the problem there.
The examples were run on main, on small test sites.

### A check turns into a restriction on every site

Every page must have a folder of its own, and nothing needs that.

- If two pages are in the same folder, the build stops, even if the site has no
  links in it. For example, list `src/page/pricing.tsx` and
  `src/page/contact.tsx` as `/pricing` and `/contact`. The error is:

  ```
  two pages claim src/page/ — routes /pricing and /contact; a directory is one page's identity
  ```

- It comes from markdown links. A link can point at a page's file
  (`../pricing/index.tsx`), or only at its folder (`../pricing/`). With two pages
  in the folder, Hardkopy can't tell which one is meant.
- That should be an error about the one link that's ambiguous. Instead it became
  a rule about how every site is laid out.
- The rule then got treated as basic to Hardkopy.
  [rules.md](/website/doc/src/page/design/rules/rules.md) has it as "every page
  is a directory", and the intro taught it to newcomers.

### Checks are missing

- Links are checked in three separate places: markdown links, `routeTo`, and
  links typed by hand, which are searched for in the finished HTML.
- None of them covers an image address typed by hand. `<img src="/lgoo.svg" />`
  is published broken, and the build says nothing.

### Checks come too late

- A site that has a feed must also set `canonicalBase`, the site's address. The
  build has both from the start. But it deletes the last good site and writes
  every page before it stops to say that the address is missing.

### Where it isn't a problem

- The list of pages is put together and checked once, before anything is
  rendered. So a markdown link to a component that isn't a page already fails the
  build, with a clear message.

## Causes

- An LLM added features one at a time, each on top of the last, to get what the
  author asked for working.
- It tied the design to whatever was easy to write at the time. The author
  suspects that wanting clean URLs, such as `/pricing`, led to the folder rule.
  Clean URLs don't need it: they come from the route, and not from where the
  source file is.
- The author didn't review the code as it was written, so nobody noticed.

## The direction

- The build should know what the site is, as a whole, in a form that anything can
  use. Checks are one example, and shipping some of it to the browser for
  client-side search is another
  ([vision.md](/website/doc/src/page/design/vision/vision.md)). Don't design for
  the examples: the next use will be one that nobody has thought of yet.
- Hardkopy makes a rule about a site's layout only if it truly can't work without
  it. The pages are listed by hand, so it shouldn't matter where a page's file is.
- Two pages can share a folder. A markdown link to a folder works if there's one
  page in it, and fails the build if there are more. What counts is the pages
  listed in `src/sitemap.tsx`, and not every `.tsx` file, because a folder can
  have components in it too.

## Earlier work

An abandoned prototype, the branch `doc-for-people`, fixed 43 problems one at a
time, and the author rejected it for fixing symptoms. Its notes are on main:

- [handover.md](../doc-for-people/handover.md) says what it was, and why it was
  abandoned.
- [problem.md](../doc-for-people/problem.md) lists the problems, which are still
  open on main.
- [root-cause.md](../doc-for-people/root-cause.md) is its attempt at the causes.
  Most were only read from the code, so check one before relying on it. Cause 2 is
  the closest to this: "Nothing knows all the files of the site before the first
  one is written".
