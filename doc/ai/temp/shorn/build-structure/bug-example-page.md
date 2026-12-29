# Bugs found while adding the example page

A pack is called a bundle since 2026-12-27, and its file is `bundle.ts`.

Fixed on 2026-12-28: there are no packs any more, and no script is made for a stylesheet.

This was found on the documentation site, `website/doc/`, with the Hardkopy in its lock file.

- A pack that declares no islands still gets a script published, and no page loads it. The site's pack,
  `website/doc/src/pack.ts`, only imports a stylesheet, and the build writes a small `pack-….js` for it as
  well as the stylesheet.
  - To see it, run `npm run build` in `website/doc`, and search `out/site/` for the name of each script in
    `out/site/assets/`. One of them isn't named by any file.
  - Number 28 in [problem.md](../doc-for-people/problem.md) is about the same unused script, when it has a
    page's text in it. This one happens with any pack that has no islands.
