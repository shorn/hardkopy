# handover: what is left of the branch `doc-for-people`

An LLM session wrote docs and fixed bugs on this branch, 2026-12-26 to 27. The author rejected both. Read this before
you use anything from it.

## What the author decided

- This branch never gets merged.
- The bugs in `problem.md`, beside this file, get handled in a separate session.
- The docs in `doc/intro/`, `doc/use/` and `doc/maintain/` are mostly unreadable. The author may port some of them one
  day, a line at a time.

## What the author found

- Problem 1, images that are missing from the built site, was fixed at the symptom. The session added image formats, and
  didn't ask why a site with a type error could be built.
- The cause is that `npm run build` doesn't run tsc. Only `npm run check` does. That isn't how Hardkopy should work.

## What was checked about that

This was run on 2026-12-27, with the original Hardkopy, in a copy of the doc site.

- tsc refuses an import of a `.webp` or `.mp4` file, with "Cannot find module". So a build that runs tsc would have
  stopped problem 1, and also problem 27, imported videos and PDFs.
- tsc accepts both if the site loads the types of `vite/client`, because they declare every `*.webp` and `*.mp4`.
  The doc site and hello-world don't load them.
- `npm run check` takes 2 seconds there, with prepare, tsc and eslint.
- `lifecycle.md` lists the check as step 3, before the bundle. Nothing in the build makes that happen.

## Not decided

- Where tsc should run. The session suggested `build()` in Hardkopy, because each site's `package.json` can forget it.
  The author hasn't agreed to that.
- Whether Hardkopy should support more image formats, or only refuse them clearly. On `main`, supporting only `.png`,
  `.jpg` and `.gif` is deliberate.
- Whether markdown headings should have ids. That was a new feature, listed as a problem.

## How to use `problem.md`

- Start from `main`, and not from this branch's code.
- The problems are real, but they are symptoms.
- `root-cause.md`, beside this file, is the session's own later attempt at causes. Only its first one was tested.
- The "Fix" lines say what the session did, and not what is right.
- The first three under "Not fixed" were caused by this branch, and aren't on `main`.
- A test from this branch shows that a problem happens. Some also check this branch's error messages, or its choice of
  fix.

## How to use the docs

- They describe this branch, and not `main`. For example, `main` has no links to headings, and fewer image formats.
