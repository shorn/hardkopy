# Design principle: meet the developer in their source files

This is a draft. The author agreed with the idea on 2026-12-28, and hasn't settled the wording. It isn't in the
design docs yet.

- The developer of a site works in source files, in an IDE. So Hardkopy should meet them there, and not in the site
  that it builds from those files.
  - Routes, published addresses and finished HTML belong to the built site. A developer who's given one of those has
    to work out which source file it came from.
- Hardkopy's job ends when the developer can fix a problem, and not when it has found the problem.

## Why it's written down

The [plan](./plan.md) for the build's structure is mostly about what the build has to find. It says little about how
the developer gets from an error to the fix, because the author never raised it during that work. So the gaps in
[bug.md](./bug.md) that link here are probably one flaw in the design, and not separate mistakes.

## Where it showed up

The author met the first two while reviewing the doc site's example page:

- An address in the source has to have the folder that the site is published in, as in `/hardkopy/kopi.svg`. That's how
  the published site sees the file `public/kopi.svg`, and the IDE can't follow it.
- An error about a broken address named the page's route, `/example`, and no file. That's fixed: it now gives the file and
  line when they're known.

Other entries in `bug.md` link here too, where the developer is left to find the source of a problem alone.
