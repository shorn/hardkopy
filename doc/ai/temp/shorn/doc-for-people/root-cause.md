# Root causes of the problems in `problem.md`

Since 2026-12-27 a pack is called a bundle, and the shell is called the layout.

The session that wrote the abandoned prototype's fixes also made this attempt at
their causes. [handover.md](./handover.md) says what the prototype was.

- Everything here is about main. The numbers are the ones in
  [problem.md](./problem.md).
- Only cause 1 was tested. The others were only read from the code, so check a
  cause before you rely on it.
- [unstructured-build.md](../doc-intro/unstructured-build.md) was written later. It
  describes a design problem that's behind some of these.

## Shared causes

1. **A page can contain an address that nothing publishes: 1, 27, 51.** If Hardkopy
   doesn't publish a kind of file, Vite gives the import its dev address, and that
   goes into the page.
   - The build doesn't run tsc, which refuses all of these imports, unless the site
     loads the types of `vite/client`.
   - A rule can catch it without tsc: give such an import a placeholder for an
     address, and refuse a page that contains it. As an 18-line experiment on main,
     that stopped every case, and all 117 tests passed.
   - Refusing the import itself is wrong. The host, which is the Vite server that
     loads the site's code during a build, also loads the code of islands, where
     such an import is fine.
2. **Nothing knows all the files of the site before the first one is written: 6, 25,
   26.** `compose()` deletes the old site, and then each step writes its files over
   the ones before. Only two kinds of clash are checked.
3. **Escaped and real names are compared as plain strings: 2, 3, 10, 31, 37, 38, 39,
   42.** A name on disk, a URL and a CSS `url()` are written differently.
   `address.ts` separates kinds of path, but not these.
4. **Whatever gets imported gets published: 7, 28.** A site imports a draft to leave
   it out of a list, and its pictures and text go along.
5. **Nothing separates code for the build from code for the browser: 4, 52.** A
   page's file has both kinds, so an island that imports one thing from it gets
   everything.
6. **Finished HTML is searched with regular expressions and lists made by hand: 8,
   34, 35, 36.** A comment says that React's escaping makes this safe, but raw HTML
   and scripts don't go through it.
7. **Vite's settings are only partly followed: 13, 14, 40, 49.** Hardkopy works
   around Vite from the outside, so it misses a restart, a port, or a setting that
   is a function.
8. **`preview` guesses what a file is from its name: 11.** The built site doesn't say
   which `.html` files are pages.
9. **A feed's path isn't checked, and a route's is: 32, 33.**

## Causes of a single problem

- 5: a pack knows its file, but not its export, so its browser code always starts
  the default export.
- 9: deliberate. A comment in `build.ts` says that a `NODE_ENV` that is set wins.
- 12: the check for the folder compares text, and `out/site-old` starts with
  `out/site`.
- 15: `/asset-root/` images skip the check that other images get, and dev only
  watches `src/`.
- 17: the shell is called before the list of routes is set.
- 18: only scripts are counted.
- 29: each island is rendered by itself, and `useId` is only unique within one
  render.
- 30: JavaScript gives `undefined` for text with a bad escape, and `?? ''` turns that
  into nothing.
- 41: `/logo.png` is read as a path on the disk.

## Not bugs in the code

- 16 is a new feature.
- 19 to 24 and 43 are wrong docs, unclear messages, an old lock file, and a missing
  editor feature.

## Where the prototype's session would have started

The author hasn't agreed to any of this.

- Decide on tsc in the build and the placeholder rule. With those, the extra kinds of
  image aren't needed, and neither is the prototype's check of the finished HTML for
  27.
- 2 is next, because 25 can overwrite the author's own file.
- 4 and 5 are design questions, and not repairs.
