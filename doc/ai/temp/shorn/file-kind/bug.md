# Bugs found while working on file-kinds

None is fixed. All were there before this work.

- On Windows, a file in `public/` loses its generated type if only the capitals of its name change.
  - To see it, run `prepare`, rename `public/kopi.SVG` to `public/kopi.svg`, and run `prepare` again. There's no
    `out/public-sidecar/kopi.svg.d.ts` then, so an import of the file is a type error. Running `prepare` once more
    brings it back.

- A script can get another name from one build to the next, although nothing changed.
  - To see it, build the test site `hardkopy/test/fixture/browser-code` several times, with other builds running at the
    same time. Its script is sometimes `assets/load-BWI7VjbD.js` and sometimes `assets/load-uSxjyAPN.js`. Seen on
    Windows with vite 8.0.16, in 2 of 5 comparisons of two identical copies.
  - A reader's browser then downloads a script again that it already has.
- `doc/ai/temp/shorn/build-structure/compare-builds.ts` doesn't work on Windows, and doesn't say so.
  - It can't load any of the test sites there, because it imports them by a path such as `C:\…`, and node only takes a
    `file:` URL. All 48 are refused with the same error before and after, so it reports no difference for them, whatever
    changed.
  - It also reports differences in the doc site between two identical copies, because the name of the island-starter's
    script depends on the folder that Hardkopy is in.
