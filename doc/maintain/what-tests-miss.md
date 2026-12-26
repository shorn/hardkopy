# What the tests don't notice

The tests are good at what a build writes, and at the mistakes that a build
refuses. To see what they miss, each thing on this page was broken on purpose,
and all the tests still passed.

Read the first part, and then the part about your kind of change. If your kind
of change isn't here, the tests can still miss a mistake in it. So look at the
change in a site, both in `npm run dev` and in a build.

(On this page, the top folder is the one that you cloned. The inner folder is
the `hardkopy` folder inside it, and paths such as `internal/host.ts` start in
the inner folder.)

## Any change

The tests run the TypeScript source. They never use the compiled code in
`dist/`, and they don't notice a mistake in the top folder's `package.json`. A
site depends on both. So commit your change, and [install the commit in a
site](./make-a-change.md). That's where you find out that:

- you used a package that's only in the inner folder's `package.json`
- you made a new folder that sites import from, and forgot to add it to
  `exports` in the top folder's `package.json`
- your code reads a file that isn't TypeScript, such as a template, and tsc
  hasn't copied that file to `dist/`

## An option for `build()`

`dev()` takes the same options as `build()`. So `dev()` accepts your new option
too, and ignores the option until you pass it on, in `tooling/dev.ts` and
`internal/dev-server.ts`. To see how, search for `canonicalBase`, an option
that's already passed on. In `BuildOptions`, write `yourOption?: string`, so
that a site can leave it out. In the types in `internal/`, leave out the
question mark, and write `yourOption: string | undefined`. Then tsc tells you
where you forgot to pass it on.

## A type that sites use

Nothing checks the types in the sites that the tests build. Say that you change
the type of a page, so that every page must have a `route`. All the tests pass,
and every site that has a page without a `route` gets a type error. So run
`npm run check` in a site.

Do the same if you changed `internal/sidecar.ts`. The type files that it writes
are pieces of text in there, and your editor doesn't check text.

## A kind of image

A new kind of image, such as `.webp`, goes in four places:

- `IMAGE_MIME` in `internal/image-modules.ts`, which does the work
- `KIND_DECLS` in `internal/sidecar.ts`, for tsc
- `MIME` in `internal/static-server.ts`, for `preview()`
- the error in `internal/md-transform.ts` that lists the ones you can use

## Code that runs in the browser

The tests click on things, and see if they work. The tests don't look at the
browser's console, or at the size of a script. So if you changed `browser/`,
`build-library/island.tsx` or `internal/bundle.ts`, look at the console and the
size yourself, on the built page of the test site `island`. [Tests](./test.md)
says how to open that page.

- The page's script should be about 190 kB. If it's 390 kB, it has React's
  development version in it. The first line of `build()` prevents that, by
  setting `NODE_ENV` before Vite does.
- The console should only say that there's no `favicon.ico`. If it says
  `hydration recovered`, the HTML from the build wasn't what React expected, and
  React has made the HTML again. The page still works, so no test fails.

If you changed `internal/bundle.ts`, look at the styles too, in a site with two
packs. (A pack is a file in a site that says what a page loads in the browser.)
Make both packs import the same file, and make that file import a stylesheet.
The pages of both packs should have the stylesheet. No test site has two packs
like that.

## Settings that seem to do nothing

These settings are for sites that have Hardkopy in `node_modules`. The test
sites don't, so the tests pass without them:

- `ssr: { noExternal: ['hardkopy'] }` in `internal/host.ts` is for a site that
  has a commit installed. Without this setting, the build stops with an error if
  a page uses `routeTo()`, the function for a link to another page.
- `resolve: { dedupe: ['react', 'react-dom'] }` in `internal/host.ts` and
  `internal/bundle.ts` is for a site that's linked to your clone. Without this
  setting, the site has two copies of React. Then the build stops, or everything
  that's made with React disappears in the browser.

[Make a change](./make-a-change.md) says how to link a site, and how to install
a commit.

## The dev server

Check that a page still recovers from a mistake. In a page, import a file that
doesn't exist, look at the error in the browser, and then make the file. The
page should come back by itself.

`127.0.0.1` in `internal/dev-server.ts`, `internal/static-server.ts` and
`internal/host.ts` keeps other people on your network out. Without `127.0.0.1`,
everything still works, so you don't notice that other people can open your
site.

## An error

About a third of the errors have no test. If you've changed something near an
error, search the inner folder's `test/` for the words of the error. If they
aren't there, make the mistake in a site, and see if the build still stops.

## A path

`normalizePath()` is for Windows, where a path has backslashes in it. On Linux
and on a Mac, it does next to nothing. The tests in Docker run on Linux, so they
don't notice a missing call. Use `normalizePath()` when you turn a path into a
URL or an import, or compare it with another path.
