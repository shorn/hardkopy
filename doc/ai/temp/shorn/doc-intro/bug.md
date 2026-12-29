# Bugs found while reworking the intro docs

Since 2026-12-27 `hardkopy/internal/bundle.ts` is `hardkopy/internal/compile-bundles.ts`.

## The build has no structure

Hardkopy's build has no structure of its own, so anything new that needs to know
about the site, such as a check, is hard to write, and it isn't obvious where it
belongs. This is the big one, and it has its own file:
[unstructured-build.md](./unstructured-build.md). Read that before you fix any
other bug, because it may only be a symptom.

One effect is that Hardkopy refuses two pages in the same folder.

## Fixed: a site can't use two versions of React

Fixed on 2026-12-28, by taking the setting out of both files. `hardkopy/internal/own-react.ts`
sends only Hardkopy's own imports to the site's React.

Different pages can use different frameworks, such as React on one page and Preact
on another. They can't use different versions of React. The build passes with no
warning, and the page with the other version breaks in the browser.

To make it happen, on a site that uses React 19:

1. Install React 18 beside it, under other names: `react18` for `react@18.3.1`, and
   `react-dom18` for `react-dom@18.3.1`. Make sure that `react-dom18` finds
   React 18 when it imports `react`, and not the site's React 19.
2. Make a page with an island that starts with `createRoot` from
   `react-dom18/client`, and another page with an island that uses React 19.
3. Run the build. It passes.
4. Open the page with React 18. Its island doesn't show, and the browser's console
   has "activation failed" and "createRoot is not a function". The other page works.

This was run on main, in a simulated browser (jsdom) and not a real one.

### Why it happens

- [bundle.ts](/hardkopy/internal/bundle.ts) and
  [host.ts](/hardkopy/internal/host.ts) set
  `resolve: { dedupe: ['react', 'react-dom'] }`. So every import of `react` or
  `react-dom` gets the site's own copy, even an import inside `react-dom18`.
- With that setting taken out of both files, both pages work, each with its own
  version.
- The setting is there for one situation. A site that links to a local Hardkopy
  folder, to work on Hardkopy itself, can also reach the React that's installed in
  that folder. React breaks when a page mixes two copies.
- So a fix for people who work on Hardkopy became a restriction on every site. The
  folder rule came about in the same way: see "Causes" in
  [unstructured-build.md](./unstructured-build.md).

## The folder names `src`, `out` and `public` are fixed

Hardkopy assumes that a site's folders have these names. They're written into eight
files under `hardkopy/tooling/` and `hardkopy/internal/`, and a site has no way to
say otherwise.

To make it happen, rename a site's `public/` folder and run the build. The files in
it are left out of the site, and nothing says so unless a page uses one of them.

This comes from reading the code, and hasn't been run.
