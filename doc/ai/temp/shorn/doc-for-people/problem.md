# Problems in Hardkopy that the prototype found

Since 2026-12-27 a pack is called a bundle, and the shell is called the layout.

The abandoned branch `doc-for-people` found these.
[handover.md](./handover.md) says what the branch was, and why it was abandoned.

- None of the branch's fixes was merged.
- The new [structure of the build](../build-structure/plan.md) fixes these, on the branch
  `build-structure`: 2, 6, 10, 11, 25, 26, 32, 34, 37, 38, 41, 44 and 45. A file that isn't
  published (1 and 27) stops the build now, with what to do.
- There are no packs or bundles any more since 2026-12-28, which fixes 4, 5 and 28. Browser code
  gets a page's address as a prop, and the build refuses the parts of Hardkopy that only work in a build.
- `preview` is Vite's own server now, which fixes 12 and 53.
- These don't happen on main any more either: 8, 17, 18, 31, 33, 35, 36 and 42. That was checked on
  2027-01-02, by reading the code and its tests, and not by making each one happen.
  - 8: the `cite` of a `<blockquote>` still isn't checked, and that's on purpose.
    `hardkopy/internal/check-address.ts` says why.
  - 18: the build doesn't print a line about packs now. It says how many scripts and stylesheets each page has.
- A number that isn't in any of these points can still be open.
- They were found and tested on the branch. Most haven't been tested again on
  main, so make a problem happen there before you work on it.
- They're real, but they're symptoms. Read [root-cause.md](./root-cause.md) first,
  and [unstructured-build.md](../doc-intro/unstructured-build.md), which describes
  a design problem behind some of them.
- "Prototype" says what the branch did about a problem, and not what is right.
- "Test" names a test on the branch that fails without the branch's fix. It shows
  how to make the problem happen. Some of these tests also check the branch's own
  error messages, or its choice of fix, so don't copy them as they are. The files
  are in `hardkopy/test/` on the branch, such as:

  ```
  git show doc-for-people:hardkopy/test/contract.test.ts
  ```

- The numbers never change, because other notes use them.

## The prototype has a fix

1. `.webp`, `.jpeg`, `.avif`, larger `.svg` and `.JPG` images aren't published. On
   main, supporting only `.png`, `.jpg` and `.gif` is deliberate.
   - Prototype: one list of kinds, used everywhere.
   - Test: image-kind, "a picture is published byte for byte, and sent as its own
     type"
2. Links to names with accents or spaces are dead, or refused.
   - Prototype: compare addresses without their escapes.
   - Test: contract, "a link is found whether or not its address is escaped"
3. `${}` in the address of an `md` link gives a dead link.
   - Prototype: the build refuses it.
   - Test: contract, "a value inside a link's address is refused, saying what to
     write"
4. An island that uses `routeTo` or markdown dies in the browser.
   - Prototype: the build refuses it, and dev shows an error.
   - Test: contract, "an island that leads to build-only code fails the build";
     dev-declared, "… shows why it is gone"
5. With two packs in one file, one pack's islands never start.
   - Prototype: the build refuses a second pack in a file.
   - Test: contract, "a pack that isn't its file's default export fails the build"
6. The build replaces files from `public/` that have the name of one of its own.
   - Prototype: it refuses, and names both.
   - Test: contract, "a public/ file that the build would replace fails the build,
     naming both"
7. A draft's pictures are published.
   - Prototype: publish a picture only if something on the site has its address.
   - Test: contract, "a picture is published only if the site shows it, and the
     build says so"
8. A typed URL without the site's folder isn't noticed in `action`, `data`, `cite`
   or `<meta>`.
   - Prototype: check those too.
   - Test: prefix, "in any other place on a page that a browser takes a URL from"
9. With `NODE_ENV` set to something else, a site gets React's development version.
   This is deliberate: a comment in `build.ts` says that a `NODE_ENV` that is set
   wins.
   - Prototype: only a warning after the build.
   - Test: contract, "a build with another NODE_ENV says that its scripts are
     development versions"
10. `preview` crashes on a badly escaped address.
    - Prototype: it answers 404.
    - Test: urls, "a URL with a broken escape is one that the site does not have"
11. `preview` gives a 404 for a `.html` file from `public/`.
    - Prototype: it serves the file.
    - Test: urls, "a .html file from public/ answers at its own name"
12. `preview` serves files from a folder such as `out/site-old/`.
    - Prototype: it only serves what is in `out/site/`.
    - Test: urls, "preview serves nothing from outside the built site"
13. Dev stops refreshing pages after a change to `vite.config.ts`.
    - Prototype: it watches Vite's new server too.
    - Test: dev-reload, "an edit shows after vite.config.ts has changed"
14. A second dev server doesn't refresh its pages.
    - Prototype: hot reload uses dev's own port.
    - Test: dev-reload, "an edit shows while another dev server is running"
15. A missing `/asset-root/` image leaves dev stuck until a restart.
    - Prototype: the page loads once the file is there.
    - Test: dev-reload, "a picture that was missing shows once its file is there"
16. Markdown headings have no ids. This is a new feature, and not a bug.
    - Prototype: ids as on GitHub.
    - Test: contract, "a heading in markdown has an id made from its words, unique
      on the page"
17. `routeTo()` called directly in the shell fails.
    - Prototype: it works.
    - Test: contract, "routeTo works directly in the shell"
18. `Packs: none` is printed for a pack that only has styles.
    - Prototype: print its stylesheet.
    - Test: contract, "the last line names a pack that only has styles"
19. Errors tell the reader to see `goal.md`, which a site doesn't have.
    - Prototype: removed. No test.
20. `package-lock.json` has a Vite with a known vulnerability.
    - Prototype: Vite 8.4.6. No test.
21. "Go to definition" on a `.md` or picture import opens a generated file.
    - Prototype: it opens the real one.
    - Test: editor, "Go to definition" on a content import opens the content file
22. `site-anatomy.md` is wrong about when npm stops with `EALLOWGIT`.
    - Prototype: corrected. No test.
23. `package.json.md` in hello-world is wrong about `allowScripts`.
    - Prototype: corrected. No test.
24. A comment in the doc site's `md-vocabulary.tsx` is wrong about `useHighlight`.
    - Prototype: corrected. No test.
25. If `public/sitemap.xml` is a symlink, the build overwrites the file that it
    points to.
    - Prototype: links are copied as files.
    - Test: contract, "a link in public/ is published as the file that it points
      to"
26. Some refused builds have already deleted the last good site. One case was
    tested on main: a site with a feed and no `canonicalBase`.
    - Prototype: refuse before anything is written.
    - Test: contract, "a refused build leaves the last good site in place"
27. An imported video or PDF works in dev, and isn't on the site.
    - Prototype: the build refuses it, and says to use `public/`.
    - Test: contract, "an imported file that the site would lack fails the build"
28. If a styles-only pack imports a page, the page's text is published in an unused
    script.
    - Prototype: delete the script.
    - Test: dev-declared, "build-only code that no browser runs is no problem"
29. Two React islands on a page get the same ids from `useId`.
    - Prototype: a prefix for every island but the first.
    - Test: coexist, "two React islands on a page have ids of their own"
30. An `md` template with a backslash as in `C:\xampp` loses its text.
    - Prototype: the build refuses it.
    - Test: contract, "a template with a backslash that takes its text away is
      refused"
31. A route such as `/caf%C3%A9` is published where no address leads.
    - Prototype: the build refuses it.
    - Test: contract, "a route with escapes in it is refused, saying how to write
      it"
32. A feed path without a `/` in front gives a wrong address on a site in a folder.
    - Prototype: the `/` is added.
    - Test: prefix, "sitemap.xml, robots.txt and a feed give full addresses with
      the prefix"
33. A feed path that ends in `/` stops the build with a bare `EISDIR`.
    - Prototype: an error that says what's wrong.
    - Test: contract, "a feed whose path is not one of a file fails the build"
34. Links to `#top` and `#:~:text=…` are refused, although they work.
    - Prototype: allowed.
    - Test: contract, "a heading in markdown has an id made from its words, unique
      on the page"
35. Text in a `<script>` that looks like a link is checked as one.
    - Prototype: scripts, styles and comments are left out.
    - Test: contract, the same one as 34
36. A code sample with `data-island="…"` in it is refused as an unknown island.
    - Prototype: only look inside tags. No test.
37. CSS with an image named like `hero (1).gif` or `my hero.gif` is refused.
    - Prototype: read CSS escapes.
    - Test: contract, the same one as 2
38. An image with `#`, `%` or `?` in its name gets a broken address.
    - Prototype: those become dashes.
    - Test: image-kind, the same one as 1
39. A markdown image written with `%20` for a space is refused.
    - Prototype: found by its real name.
    - Test: image-kind, the same one as 1
40. A function as Vite's `assetsInlineLimit` is ignored.
    - Prototype: it's called.
    - Test: image-kind, the same one as 1
41. `import logo from '/logo.png'`, for a file in `public/`, stops the build.
    - Prototype: it gives `/logo.png`.
    - Test: image-kind, "an import of a file in public/ gives its address there"
42. Dev answers a badly escaped address with a 500.
    - Prototype: 404.
    - Test: urls, the same one as 10
43. Errors for a route with a space, an unlisted page and a linked PDF don't say
    what to do.
    - Prototype: reworded.
    - Test: contract, "a derived route is shape-checked …" and "an md link to a
      file such as a PDF is refused …"

## The prototype has no fix

44. A misspelt `<img src="/logo.svg">` goes out broken, and the build says nothing.
    This was tested on main.
45. A relative link typed in TSX or an `md` template, such as `./nope`, isn't
    checked.
46. `${import.meta.env.BASE_URL}/logo.svg` gives `//logo.svg`, which a browser
    takes for another website.
47. A page with the route `/pricing.html` ends up in `pricing.html.html`.
48. An image that Git LFS hasn't downloaded is published as LFS's small text file.
49. If `vite.config.ts` sets `publicDir`, the build still copies `public/`.
50. An `md` template with text right behind the backtick keeps its indentation,
    which can turn text into a code block.
51. An address from a `?url` import isn't checked in an island's props, and is
    missing on the site.
52. A web worker that uses `routeTo` or markdown fails in the browser, and the
    build doesn't refuse it.
53. `preview` sends PDFs and videos as `application/octet-stream`, so a browser
    downloads them.
54. A page can't preload a font, because nothing gives it the font's address.
55. Two pasted SVGs with the same id, such as Illustrator's `Layer_1`, stop the
    build.
56. A pack from an npm package needs extra Vite settings for React or a stylesheet,
    and fails in some npm workspaces.
