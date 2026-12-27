# The abandoned prototype `doc-for-people`

On 2026-12-26 and 27, an LLM session wrote docs for people on the branch
`doc-for-people`. Testing those docs turned up problems in Hardkopy, and the
session fixed them there too. The author rejected both the docs and the fixes. The
branch is a prototype now, and it never gets merged.

These files are its notes, rewritten for main, so that other work can use them:

- [problem.md](./problem.md) lists the problems. They're real, and none of the
  fixes is on main.
- [root-cause.md](./root-cause.md) is the prototype's own attempt at what causes
  them.

The branch ends at commit `288fd94da7cbbf4ee10524d8d19f043b5b325c34`.

## Why it was abandoned

- The code fixed symptoms.
  - For example, some kinds of image are missing from the built site (problem 1).
    The prototype added support for those kinds. It didn't ask why a site with a
    type error could be built at all.
  - The author's view is that `npm run build` should have stopped it, and that it
    doesn't because it never runs tsc. Only `npm run check` does. That isn't how
    Hardkopy should work.
- The docs are mostly unreadable. The author may port some of them, a line at a
  time.
  - The two in `doc/intro/` were copied to main, and are being rewritten there.
  - They describe the branch, and not main. For example, main has no links to
    headings, and supports fewer kinds of image.

## What was checked about tsc

This was run on 2026-12-27, with main's Hardkopy, in a copy of the doc site.

- tsc refuses an import of a `.webp` or `.mp4` file, with "Cannot find module". So
  a build that runs tsc would have stopped problem 1, and problem 27 too.
- tsc accepts both if the site loads the types of `vite/client`, because those
  declare every `*.webp` and `*.mp4`. The doc site and hello-world don't load
  them.
- `npm run check` takes 2 seconds there, with prepare, tsc and eslint.
- [lifecycle.md](/website/doc/src/page/design/lifecycle/lifecycle.md) lists the
  check as step 3, before the bundle. Nothing in the build makes that happen.

## Not decided

- Where tsc should run. The prototype's session suggested `build()` in Hardkopy,
  because each site's `package.json` can forget it. The author hasn't agreed to
  that.
- Whether Hardkopy should support more kinds of image, or only refuse them
  clearly. On main, supporting only `.png`, `.jpg` and `.gif` is deliberate.
- Whether markdown headings should have ids. That's a new feature that was listed
  as a problem.
