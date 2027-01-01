# Notes: the limit on image kinds

From a chat with the author on 2027-01-01. The terms are in the
[technical concept model](../technical-concept-model/notes.md).

## What happens

- Hardkopy knows four kinds of image: `.png`, `.jpg`, `.gif` and `.svg`. If a page refers to one of
  those, it's published-as-it-is. `hardkopy/internal/image-modules.ts` does that.
- A page that refers to any other kind, such as `.webp`, stops the build. Check-types stops it if tsc
  doesn't know the kind, and check-site does otherwise.

## Why

- The first three kinds are what kopi.cloud used when this was written (kopi repo, `f9017126`).
  `.svg` was added in `fa43660`. No reason for leaving out other kinds was found.

## What to do about it

- Keep the list, and keep stopping the build for a kind that isn't on it. The author thinks that
  stopping is right, and the technical concept model says why.
- Build the source-model as part of this work, once the technical concept model is solid enough. The
  author wants it. It says what happens to each referenced-file, and which ones are of an unknown
  kind. One of those can stop the build right there, with a message that says why.
- Suggested, and the author hasn't said yes to it yet: add the common kinds that are missing, such
  as `.webp`, `.jpeg` and `.avif`. An extension in capitals, such as `.JPG`, isn't recognised either.
- Rejected: publishing every referenced-file that isn't code. It would publish files by mistake, such
  as a `.vue` file whose Vite plugin is missing.
