# Plan: build what design.md describes

[design.md](./design.md) says how a site's code reads and why. `/doc/ai/skill/plan-writing/skill.md` says how
to act on a plan. An LLM wrote this on 2026-12-28, and the author hasn't accepted it yet.

## The goal

- **A site's code says what runs in the browser, and when.** The menu, the search box and both picture viewers
  work on the doc site, written the way the design describes.
- **A site imports a file from `public/`, and never has to type its address.** Markdown gives the path to the file.
- **`routeTo` gives the same address wherever it's called.**
- **A mistake stops the build**, and the message leads to the fix. The design lists the mistakes, and what gets
  through.
- **A site can have its build code, its browser code and what both use checked separately**, and a simple site
  still has one `tsconfig.json`.
- **The old way is gone**, from Hardkopy, its tests, the doc site and the docs. The docs explain the new one.

## What's decided, and what isn't

- The author decided what's under "What's decided" in [design-prompt.md](./design-prompt.md), and the list at the
  end of the design. Ask before going against one of those.
- Everything else in the design is one way that worked in a prototype. If you find a simpler or better one, use it,
  and tell the author first if a site's code would read differently.
- The sketches and the error messages show intent. The doc site's menu, for example, should be a good menu. The
  sketch of it was only there to show an island.

## Reviewing it in pieces

The author reviews and commits one piece before the next one starts. So each piece makes sense without the later
ones, and leaves Hardkopy and the doc site working. Files from `public/` and the separate type checks don't depend
on the islands. How to divide the rest is up to you.

## How the author knows that it worked

- They open the doc site on a computer and a phone, in dev and from a build, and use the menu, the search box and
  the picture viewers. With JavaScript off, everything can still be read, and every link works.
- They make some of the mistakes in the design's table, and each stops the build with a message that they can act on.
- A page without an island loads no script, and is published as it was before, but for the names of its stylesheets.
- Hardkopy's existing tests pass. A test only changes if it's about something that the design changes.

## Traps

These go wrong without the build saying so.

- Vite removes what an entry file exports, unless it's told not to. The build passes, and no island starts.
- React leaves marks out of ordinary page HTML that it needs for hydrating. The page looks right, and only the
  browser's console complains.
- `tsc -p` ignores the other projects that a `tsconfig.json` refers to, so their mistakes get published.
- In dev, Vite treats an installed Hardkopy differently from a linked one. Something can work with only one of them.

## Not in this plan

- The full search, and `builtFile`, which only the full search needs. The search box finds pages by title, description
  and search terms.
- Preload.
- Upgrading kopi.cloud. It pins an older Hardkopy, so nothing breaks there until somebody does.
- Trying IDEA. The author will come back to the design if it has a problem.
