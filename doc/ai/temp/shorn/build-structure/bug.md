# Bugs found while working on the build's structure

These four were made to happen on small test sites on Linux. They're fixed, by the part of the
[plan](./plan.md) that makes a model of the site, and each has a test. Under the other headings,
everything is open but the ones that say "Fixed". Those are fixed by the
[plan for errors that lead to the source](../error-location/plan.md).

- A stylesheet can't use a file from `public/`. With `public/logo.svg` there,
  `background: url(/logo.svg)` stops the build with "dangling css url() refs".
- A symlink in `public/` is published, but a link to it stops the build with "matches no
  declared route or emitted file".
- The routes `/About` and `/about` build without a warning, as `About.html` and
  `about.html`. Windows can't hold both, so one page should replace the other there. That
  part wasn't tried.
- The routes `/x` and `/x.html/y` stop the build with a bare `EEXIST`, after the last good
  site has been deleted.

## Caused by writing every page from a tree

The build didn't have these two before it wrote every page from a tree. The first is new because the build now looks at the
page as a browser reads it. The second is a loss in the libraries that read and write the tree, and
doesn't happen inside an island that React or another framework rendered.

- `<p><a id="cta" href="/"><div>Card</div></a></p>` stops the build with `duplicate id "cta"`. A
  `<div>` can't be inside a `<p>`, so a browser really makes two links from that, both with the id.
  The message doesn't say so, and the source only has one.
  - The message now has the line of the link. Without the id, nothing says anything: the page is published as a browser
    would repair it, with two links, and that's valid HTML, so html-validate finds nothing in `out/site/` either.
    [Hardkopy isn't an HTML validator](/website/doc/src/page/design/goal/goal.md), so a check for this was taken out again.
  - [dx-principle.md](./dx-principle.md) has the likely cause: the message is about the page as a browser reads it, and
    not about the source.
- `<select><button>c</button><option>1</option><input></select>` is published without the button. It
  only happens when the select has an `<input>` or something else that ends it early.

## Found while making the model, and not part of it

- Two builds at the same time can stop each other with a bare `ENOTEMPTY: directory not empty, rmdir
  '…/node_modules/.vite/deps'`, when their sites share a `node_modules` folder. Each build's Vite host
  deletes that cache when it's out of date, while the other one is writing it. The last good site is
  left alone.
  - It happened once in about 30 runs of [compare-builds.ts](./compare-builds.ts), which builds four
    test sites at a time. It was the first run after `package-lock.json` had changed. The code from
    before the model does it too.
  - To see it, build a test site while a loop keeps writing files into
    `hardkopy/node_modules/.vite/deps/`.
- Dev can go on showing an error for a mistake that's already fixed, until another file is edited. It
  happens when a page is asked for in the moment between saving a file and Vite noticing it. A browser
  that waits for dev's own reload doesn't do that, so it's mostly a script or a quick refresh.
  - To see it, rename an imported image, wait for dev to notice, change the import in `sitemap.tsx`
    to the new name, and ask for the page at once, over and over. In about one try in ten, every
    answer is `ENOENT: no such file or directory, open '…/photo.png'`, with the old name.
  - The code from before the model does it too. The test in `hardkopy/test/dev.test.ts` that renames
    an image waits after the edit because of it.

## Found while writing the checks, and not part of them

- Fixed, but for a stylesheet that another one imports with `@import`. A `url()` that names a file in `src/` with a `%` in its name stops the build with `[postcss] URI
  malformed`, which doesn't name the `url()`. To see it, put `url('./100%.svg')` in a stylesheet, and the
  file beside it. The error comes from Vite.
  - [dx-principle.md](./dx-principle.md) has the likely cause: nothing leads from the error to the `url()` in the source.
- `url('#asset-root/font/x.woff2')` in a stylesheet is published as it is, so the font never loads, and
  nothing says so. It's how TSX names a file in the asset store. In css it's only a fragment.
- `externalUrls` takes exact addresses only. If something else builds a whole folder on the site's own
  domain, a site has to list each page in it that it links to. For example, a site at
  `https://shorn.github.io` with links to `https://shorn.github.io/hardkopy/` and to pages below that. No real
  site needs more yet, so it's a known limit.
- An address isn't checked in an island's props, or in an attribute that isn't for addresses, such as
  `data-src`. With `import clip from './clip.mp4'` in a page and `props={{ clip }}`, the island asks for
  `/src/clip.mp4`, which is only there in dev. This is number 51 in
  [problem.md](../doc-for-people/problem.md). If a script of the island imports the file, it works.

## Found while taking out the conventions, and not part of it

- An image in markdown can't be written with an escape in its address, as GitHub needs for a name with a
  space in it. With `my pic.png` beside the `.md` file, `![x](./my%20pic.png)` stops the build with
  `dangling image ref: ./my%20pic.png`. `![x](<./my pic.png>)` works.
- Dev goes on showing the old page after an edit, if the sitemap loads the page with a computed
  `import()`. Nothing says so.
  - To see it, use the test site `linked`. In its `sitemap.tsx`, load `one/index.tsx` with
    `await import(new URL('./' + 'one/index.tsx', import.meta.url).href)`. Ask dev for `/one`, change the
    text of the page's `<h1>`, and ask again.
  - The same change to `two/index.tsx` does show the edit. That page has no imports, and `one` imports a
    `.md` file. Whether that's what makes the difference wasn't looked into.
  - The code from before this part does it too.

## Found while writing transforms, and not part of them

- Fixed. When a page's own code throws an error, a build prints the wrong line number for it, and doesn't say
  which page it was. The line is one in the code that Vite made from the file. Dev gives the right
  line.
  - To see it, put `throw new Error('a mistake');` at the start of `NotFound()` in the doc site's
    `src/component/NotFound.tsx`, and build. The error is on line 7, and the message says
    `NotFound.tsx:13:8`.
  - The code from before this part does it too. An error in a transform or a check has the wrong line
    too, but its message names the page and the transform.
  - [dx-principle.md](./dx-principle.md) has the likely cause: the line number is for the code that Vite made, and not for
    the source.

## Found while fixing what a review of transforms found

- `<title>{title} | Pots</title>` in a site's layout, or in anything else that React renders, is published as an
  empty `<title>`. React wants the text in one piece there, and the build says nothing. In dev, React prints an
  error about it. `<style>` and `<script>` do the same. In TSX that a transform returns, Hardkopy joins the pieces.
  - To see it, write the doc site's title like that in `src/component/layout.tsx`, and build.
- A transform can't take out an attribute that React leaves out too, such as `onclick` or `nowrap`. With
  `<a href="/" onclick="go()">` from `dangerouslySetInnerHTML`,
  `eachElement('a', ({ onClick, ...props }) => <a {...props} />)` leaves the `onclick` there. The build can't tell
  it from a transform that left the attribute alone. One that's given the whole tree can take it out.
- `within('svg', eachElement('linearGradient', …))` publishes `<lineargradient>`, which isn't an element of a
  drawing, so the gradient is gone. The same goes for every other element whose name has a capital in it. Without
  `within` it works.
- A transform that never finishes makes the build wait for ever, and nothing says what it's waiting for. In dev the
  page never loads.
  - To see it, put `() => new Promise(() => {})` in `transforms`.
- A rehype plugin that asks for the path of its file gets nothing, because a page isn't a file that it could read.
  `file.path` is undefined. None of the plugins that were tried needs it.

## Found while renaming shell and pack, and not part of it

- `website/doc/src/page/design/rules/rules.md` says that the build refuses a file whose default export isn't its
  own bundle. Nothing does. Number 5 in [problem.md](../doc-for-people/problem.md) is what goes wrong then: with two
  in one file, the islands of one never start.
  - `bundleEntry` in `hardkopy/internal/entries.ts` only looks at whether the file is on the disk, and under the
    project's root.
- [compare-builds.ts](./compare-builds.ts) doesn't compare any of the messages for the test site
  `broken-addresses`. It builds that site without a `canonicalBase`, and the build stops at the site's feed before it
  looks up an address.
  - To see it, change the text of a message in `hardkopy/internal/look-up.ts`. The tool says nothing about that site.

## Found while reviewing the example page: typed addresses need the site's prefix

The author has changed their mind since about typing `/kopi.svg`. Code will import the file.
[design-prompt.md](../build-and-browser/design-prompt.md) says what's decided.

This works as designed, and the author wants the design changed. It's separate from the work on the build's structure.

- An address that an author types has to start with the prefix, the folder of its domain that the site is
  published in. For the doc site that's `/hardkopy`, so `website/doc/src/page/example/index.tsx` has
  `<img src="/hardkopy/kopi.svg" />` for the file `public/kopi.svg`.
  - Where a site is deployed is then written into its pages. When it moves to another folder, every typed address
    has to be edited.
  - It's an exception. Routes, redirects and a feed's path are written without the prefix, and the build adds it to
    links from `routeTo` and to imported images.
  - IDEA can't find the file. It says "Cannot resolve file 'kopi.svg'", because it reads `/hardkopy/` as a folder on
    the disk.
  - [dx-principle.md](./dx-principle.md) has the likely cause: the source has to use the published site's addresses.
- What the author wants is to write `/kopi.svg`, and have Hardkopy add the prefix.
- `decisions.md`, in `website/doc/src/page/design/decisions/`, rejects that. It says that a link that quietly becomes
  another one is confusing to read, and makes people wonder what other hidden rules there are. `rules.md` and
  `website-lifecycle.md` say much the same, so all three need to change.
- Islands are the hard part. React and other frameworks expect to find an island's HTML unchanged in the browser, so
  the build can't add the prefix to an address in there.
  - `import.meta.env.BASE_URL` gives the prefix to code that puts an address together itself, and works in a page and
    in a browser script. A function like `routeTo` would be another way.
- When this is fixed, the docs should say how to make IDEA find files in `public/`. Marking the folder as a resource
  root should do it for an address like `/kopi.svg`, but nobody has tried it.

## Found while reviewing the example page: an error about an address doesn't say which file it's in

- Fixed. When an address on a page leads nowhere, the build names the page's route and no file. The author then has to find
  the mistake alone, and calls that bad to work with.
  - To see it, change `kopi.svg` to `kopix.svg` in the `<img>` in `website/doc/src/page/example/index.tsx`, and build.
    The message is `/example: /hardkopy/kopix.svg in the src of <img> isn't on the site or in externalUrls — did you
    mean /hardkopy/kopi.svg?`
  - The route doesn't lead straight to a file, because a page's file can be anywhere, with any name. The mistake can
    also be in something that the page includes. `/example` shows `picture.md`, which has the same `<img>`.
  - The check looks at the finished HTML of the page, which doesn't say which component or `.md` file each part came
    from. The page's own file is known, because each page gives it with `export const src = import.meta`.
  - [dx-principle.md](./dx-principle.md) has the likely cause: the error names a part of the built site, and not a source
    file.

## Found while reviewing the example page: the code doesn't say when an island's function runs

This is part of a bigger design now, and the names below may not survive it.
[design-prompt.md](../build-and-browser/design-prompt.md) says what's decided.

This works as designed, and the author wants the design changed. It's separate from the work on the build's structure.

- `website/doc/src/page/example/bundle.ts` has `bundle(import.meta, { LoadedFiles: listLoadedFiles })`. Two things
  about it can't be read from the code, and the author would rather have code that says them than docs that do:
  - When the function runs. It's once per page load, when the browser has read the page's HTML. That's only visible at
    the end of `hardkopy/browser/activate.ts`, in Hardkopy's own code.
  - That the key, `LoadedFiles`, has to be the name given to `<Island>` in `index.tsx`. The page's script uses it to
    find the element that it passes to the function.
- The author expects that a site will need other timings one day, and doesn't need them now.
- A direction to consider, which isn't decided, is to name the timing in the call:

  ```ts
  export default bundle(import.meta, {
    LoadedFiles: { onPageLoad: setUpFileList },
  });
  ```

  - Hardkopy could then add another timing, such as when the island scrolls into view, without breaking a site that
    uses the first one.
  - `onPageLoad` may be the wrong name. The function runs just before the browser's `DOMContentLoaded` event, because
    the page's script is a module (tried in Chromium on 2026-12-28), and the `load`
    event is later, after the images have loaded. A timing like "scrolled into view" isn't an event of the page at all.
- As part of the same change, rename the type `Activate`, in `hardkopy/browser/activate.ts`, to `Activation`, and
  `reactActivate`, in `react.ts` beside it, to `reactActivation`. The author agreed to both.
  - The type is the function that brings an island to life, so a noun says what it is. The comments there already call it
    an activation, and the function `activate()` in the same file is something else: it runs all of them.
  - If the timing is named in the call, check that the new names still fit.

## Found while reviewing the example page: listLoadedFiles doesn't list the files

- The name of `listLoadedFiles`, in `website/doc/src/page/example/list-loaded-files.ts`, suggests that it runs when
  the button is pressed. It runs when the page loads, and only adds the click handler that lists the files.
- `script.md` beside it says the same wrong thing to readers of the doc site: "What it does when you press it is an
  ordinary function, `listLoadedFiles`".

## Found while reviewing the example page: "coloured code" means syntax highlighting

- The doc site calls syntax highlighting "coloured code" or "colours for code", so a developer has to guess what's
  meant, and won't find it by searching. The author wants it called syntax highlighting. It's in
  `website/doc/src/page/example/rest.md`, and in `transform.md`, `decisions.md` and `model.md` under
  `website/doc/src/page/design/`.
- The section in `rest.md` doesn't show how it's done. It says "You choose the languages and the theme", and not where
  or how. The sections about pictures and scripts show the code to write. This one has no code, and no link to the
  part of `transform.md` that covers it.

## Found while reviewing the example page: "Files that go with the pages" is an odd section

- The heading of this section, in `website/doc/src/page/example/rest.md`, doesn't describe what's under it. A feed, a
  redirect and a sitemap have little in common, and a redirect isn't really a file that goes with a page.
- The section shows no code for any of them.
- Rework the example page's text after two design problems above are settled: the site's prefix in typed addresses, and
  when an island's function runs. Both would change the code that the page shows.
