# problems found in Hardkopy

All fixes are on the branch `doc-for-people`, and none is on `main`. Tests are in `hardkopy/test/`, named by file and
title. Each named test fails without its fix.

## Fixed: the first 24

1. `.webp`, `.jpeg`, `.avif`, larger `.svg` and `.JPG` images weren't published. Fix: one list of kinds, used everywhere.
   Test: image-kind, "a picture is published byte for byte, and sent as its own type"
2. Links to names with accents or spaces were dead, or refused. Fix: compare addresses without their escapes.
   Test: contract, "a link is found whether or not its address is escaped"
3. `${}` in the address of an `md` link gave a dead link. Fix: the build refuses it.
   Test: contract, "a value inside a link's address is refused, saying what to write"
4. An island that uses `routeTo` or markdown died in the browser. Fix: the build refuses it, and dev shows an error.
   Test: contract, "an island that leads to build-only code fails the build"; dev-declared, "… shows why it is gone"
5. With two packs in one file, one pack's islands never started. Fix: the build refuses a second pack in a file.
   Test: contract, "a pack that isn't its file's default export fails the build"
6. The build replaced files from `public/` that have the name of one of its own. Fix: it refuses, and names both.
   Test: contract, "a public/ file that the build would replace fails the build, naming both"
7. A draft's pictures were published. Fix: publish a picture only if something on the site has its address.
   Test: contract, "a picture is published only if the site shows it, and the build says so"
8. A typed URL without the site's folder wasn't noticed in `action`, `data`, `cite` or `<meta>`. Fix: check those too.
   Test: prefix, "in any other place on a page that a browser takes a URL from"
9. With `NODE_ENV` set to something else, a site gets React's development version. Fix: only a warning after the build.
   Test: contract, "a build with another NODE_ENV says that its scripts are development versions"
10. `preview` crashed on a badly escaped address. Fix: it answers 404.
    Test: urls, "a URL with a broken escape is one that the site does not have"
11. `preview` gave a 404 for a `.html` file from `public/`. Fix: it serves the file.
    Test: urls, "a .html file from public/ answers at its own name"
12. `preview` served files from a folder such as `out/site-old/`. Fix: it only serves what is in `out/site/`.
    Test: urls, "preview serves nothing from outside the built site"
13. Dev stopped refreshing pages after a change to `vite.config.ts`. Fix: it watches Vite's new server too.
    Test: dev-reload, "an edit shows after vite.config.ts has changed"
14. A second dev server didn't refresh its pages. Fix: hot reload uses dev's own port.
    Test: dev-reload, "an edit shows while another dev server is running"
15. A missing `/asset-root/` image left dev stuck until a restart. Fix: the page loads once the file is there.
    Test: dev-reload, "a picture that was missing shows once its file is there"
16. Markdown headings had no ids. This is a new feature, not a bug. Fix: ids as on GitHub.
    Test: contract, "a heading in markdown has an id made from its words, unique on the page"
17. `routeTo()` called directly in the shell failed. Fix: it works.
    Test: contract, "routeTo works directly in the shell"
18. `Packs: none` was printed for a pack that only has styles. Fix: print its stylesheet.
    Test: contract, "the last line names a pack that only has styles"
19. Errors told the reader to see `goal.md`, which a site doesn't have. Fix: removed. No test.
20. `package-lock.json` had a Vite with a known vulnerability. Fix: Vite 8.4.6. No test.
21. "Go to definition" on a `.md` or picture import opened a generated file. Fix: it opens the real one.
    Test: editor, "Go to definition" on a content import opens the content file
22. `site-anatomy.md` was wrong about when npm stops with `EALLOWGIT`. Fix: corrected. No test.
23. `package.json.md` in hello-world was wrong about `allowScripts`. Fix: corrected. No test.
24. A comment in the doc site's `md-vocabulary.tsx` was wrong about `useHighlight`. Fix: corrected. No test.

## Fixed: found later, and not agreed with the author first

25. If `public/sitemap.xml` was a symlink, the build overwrote the file that it points to. Fix: links are copied as files.
    Test: contract, "a link in public/ is published as the file that it points to"
26. Some refused builds had already deleted the last good site. Fix: refuse before anything is written.
    Test: contract, "a refused build leaves the last good site in place"
27. An imported video or PDF worked in dev, and wasn't on the site. Fix: the build refuses it, and says to use `public/`.
    Test: contract, "an imported file that the site would lack fails the build"
28. If a styles-only pack imports a page, the page's text was published in an unused script. Fix: delete the script.
    Test: dev-declared, "build-only code that no browser runs is no problem"
29. Two React islands on a page got the same ids from `useId`. Fix: a prefix for every island but the first.
    Test: coexist, "two React islands on a page have ids of their own"
30. An `md` template with a backslash as in `C:\xampp` lost its text. Fix: the build refuses it.
    Test: contract, "a template with a backslash that takes its text away is refused"
31. A route such as `/caf%C3%A9` was published where no address leads. Fix: the build refuses it.
    Test: contract, "a route with escapes in it is refused, saying how to write it"
32. A feed path without a `/` in front gave a wrong address on a site in a folder. Fix: the `/` is added.
    Test: prefix, "sitemap.xml, robots.txt and a feed give full addresses with the prefix"
33. A feed path that ends in `/` stopped the build with a bare `EISDIR`. Fix: an error that says what's wrong.
    Test: contract, "a feed whose path is not one of a file fails the build"
34. Links to `#top` and `#:~:text=…` were refused, although they work. Fix: allowed.
    Test: contract, "a heading in markdown has an id made from its words, unique on the page"
35. Text in a `<script>` that looks like a link was checked as one. Fix: scripts, styles and comments are left out.
    Test: contract, the same one as 34
36. A code sample with `data-island="…"` in it was refused as an unknown island. Fix: only look inside tags. No test.
37. CSS with an image named like `hero (1).gif` or `my hero.gif` was refused. Fix: read CSS escapes.
    Test: contract, the same one as 2
38. An image with `#`, `%` or `?` in its name got a broken address. Fix: those become dashes.
    Test: image-kind, the same one as 1
39. A markdown image written with `%20` for a space was refused. Fix: found by its real name.
    Test: image-kind, the same one as 1
40. A function as Vite's `assetsInlineLimit` was ignored. Fix: it's called.
    Test: image-kind, the same one as 1
41. `import logo from '/logo.png'`, for a file in `public/`, stopped the build. Fix: it gives `/logo.png`.
    Test: image-kind, "an import of a file in public/ gives its address there"
42. Dev answered a badly escaped address with a 500. Fix: 404.
    Test: urls, the same one as 10
43. Errors for a route with a space, an unlisted page and a linked PDF didn't say what to do. Fix: reworded.
    Test: contract, "a derived route is shape-checked …" and "an md link to a file such as a PDF is refused …"

## Not fixed

Caused by the fixes on this branch:

- Because of 16, a page with two equal headings renders three times. A component that counts, as for "Figure 1", then
  starts at 3.
- Because of 16, a link can go to the wrong one of two equal headings, if it's in a list of another page's headings, or in
  markdown that an island gets as HTML.
- Because of 29, a site that calls `hydrateRoot` itself has to pass on `identifierPrefix: el.dataset.idPrefix`, or a
  label in its second island can lead nowhere.

Also on `main`:

- A misspelt `<img src="/logo.svg">` goes out broken, and the build says nothing.
- A relative link typed in TSX or an `md` template, such as `./nope`, isn't checked.
- `${import.meta.env.BASE_URL}/logo.svg` gives `//logo.svg`, which a browser takes for another website.
- A page with the route `/pricing.html` ends up in `pricing.html.html`.
- An image that Git LFS hasn't downloaded is published as LFS's small text file.
- If `vite.config.ts` sets `publicDir`, the build still copies `public/`.
- An `md` template with text right behind the backtick keeps its indentation, which can turn text into a code block.
- An address from a `?url` import isn't checked in an island's props, and is missing on the site.
- A web worker that uses `routeTo` or markdown fails in the browser, and the build doesn't refuse it.
- `preview` sends PDFs and videos as `application/octet-stream`, so a browser downloads them.
- A page can't preload a font, because nothing gives it the font's address.
- Two pasted SVGs with the same id, such as Illustrator's `Layer_1`, stop the build.
- A pack from an npm package needs extra Vite settings for React or a stylesheet, and fails in some npm workspaces.
