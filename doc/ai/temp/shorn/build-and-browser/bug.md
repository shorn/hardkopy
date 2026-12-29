# Bugs found while building the design

This was there before, and isn't fixed.

## `dist/` keeps the files of code that's gone

`npm run prepare` at the top of the repo compiles Hardkopy into `dist/`. It never deletes anything there. So a site that
links to a local Hardkopy can still import a file that Hardkopy no longer has.

To make it happen:

1. Compile Hardkopy on a commit from before this work, with `npm run prepare`.
2. Switch to this branch, and compile it again.
3. In a site that links to that folder, import `hardkopy/declaration/bundle`. tsc finds it, although
   `hardkopy/declaration/bundle.ts` is gone.

A site that installs Hardkopy from GitHub doesn't have this, because npm compiles a fresh copy.
