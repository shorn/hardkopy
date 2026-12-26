# Tests

On this page, the top folder is the one that you cloned, and the inner folder is
the `hardkopy` folder inside it. Run the commands here in the top folder, unless
it says otherwise. If you haven't installed Hardkopy yet,
[do that first](./make-a-change.md).

This runs the tests in Docker:

```
npm test
```

It copies the files on your disk into a container, so the tests see changes that
you haven't committed.

Without Docker, the tests need a browser on your own machine. Get the browser
once:

```
cd hardkopy
npx playwright install chromium
cd ..
```

Then this runs the tests, in about 16 seconds:

```
npm run test:host
```

Before you run `test:host`, stop `npm run dev` in every site on your machine.
Whatever port a site is on, its `npm run dev` also uses port 24678, and so do
the tests. The tests also need ports 4173 and 5173, and don't check if those are
free. If `npm run preview` has your own site on port 4173, the tests look at
your site, and the errors make no sense.

A lot of the output looks bad, because many tests break a site on purpose. Only
the end counts, where it says how many tests passed, and which ones failed.

## Only one

The first of these runs the tests that have those words in their name. The
second runs the tests in the file `urls.test.ts`.

```
npm run test:host -- -g "a redirect to an undeclared route"
npm run test:host -- urls
```

This opens a window, where you can run a test, and see the page at each of its
steps. (It doesn't work in Docker.)

```
npm run test:host -- --ui
```

A test that fails leaves a recording of its steps, and the output has the
command that opens it. Run that command in the inner folder.

## The test sites

Most of the tests build a small site, and look at the result. These test sites
are in `hardkopy/test/fixture/`. Most of them have one mistake in them, and are
named after the mistake. So if you want to see an error, build the test site
that has the mistake:

```
node -e "import('./hardkopy/test/fixture.ts').then((f) => f.buildFixture('redirect-dangling-to'))"
```

You can also open a test site in the dev server. The test site `island` has a
button that's made with React, at <http://localhost:5173/widget>:

```
node hardkopy/test/serve.ts dev "$PWD/hardkopy/test/fixture/island" 5173
```

To see the built page instead, build the test site first:

```
node -e "import('./hardkopy/test/fixture.ts').then((f) => f.buildFixture('island'))"
node hardkopy/test/serve.ts preview "$PWD/hardkopy/test/fixture/island" 4173
```

It's at <http://localhost:4173/widget>.

You don't have to compile anything for the commands on this page, because they
all run the TypeScript source. You don't have to clean up either. Each test site
is built into its own `out/` folder, which git ignores.

## Add one

Say that you've made Hardkopy refuse something that it used to accept. Make a
test site with that mistake in it, and name the test site after the mistake. All
that a test site needs is a `src/sitemap.tsx`. (Ignore the errors that your
editor shows in that file. No `tsconfig.json` covers the test sites.) Then add a
test to `hardkopy/test/contract.test.ts`, like this one:

```ts
test('a redirect to an undeclared route fails', async () => {
  await expect(buildFixture('redirect-dangling-to')).rejects.toThrow(
    /redirect \/old -> \/nowhere: \/nowhere is not a declared route/,
  );
});
```

If you reword an error, its test fails. That's on purpose, because an error has
to tell people how to fix their site.

`contract.test.ts` also has tests that build a test site, and then read the HTML
of a page in `out/site/`. The tests in `artifact.test.ts` use a browser, and the
ones in `dev.test.ts` edit a site while the dev server is running.
