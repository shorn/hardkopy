# problems found in Hardkopy

These turned up while testing what the new docs say. Each one was run on `main` at `24a0bd9`, with node 26.15.1 and npm
12.2.3 on Linux. None is fixed. Paths are under `hardkopy/`, unless they start with `website/`.

## The site goes out broken, and the build says nothing

- An imported `.webp`, `.jpeg` or `.avif`, a larger `.svg`, or an image with its extension in capitals isn't in the built
  site. Dev shows it, and only tsc complains. `resolveId` in `internal/image-modules.ts` leaves these files to Vite.
- A relative markdown link to a page is dead if the page's folder has an accent or a space in its name. The same link
  written from the root, `/café`, is refused although it's right, and so is `#crème`. The markdown parser escapes the
  address before `resolveMdHref()` in `build-library/markdown.ts` looks it up.
- `${}` in the address of a link in an `md` template gives a dead link. `internal/md-ast.ts` is meant to refuse it, and
  the same escaping hides it.
- An island in React that uses `routeTo` or markdown only gives a warning, and then doesn't work in the browser.
- With two packs in one file, the islands of the one that isn't the default export never start.
- A file in `public/` is replaced if the build writes one of the same name, such as `index.html` or `sitemap.xml`. Only
  `robots.txt` and redirects are checked.
- A picture on a page that isn't in the list is published anyway, if something imports the page. A blog's draft is like that.
- A typed URL in a form's `action`, in `<object data>`, in `cite` or in a `<meta>` tag isn't checked, and doesn't stop the build
  when the site is in a folder and the URL leaves the folder out.
- If `NODE_ENV` is set to anything but `production`, a site gets React's development version, which is twice the size.

## Dev and preview

- `preview` crashes on an address that's badly escaped, such as `/%E0%A4%A`. `internal/static-server.ts` decodes it without
  a `try`. `internal/dev-server.ts` has one.
- `preview` answers 404 for an `.html` file from `public/`, such as one that a search engine asks for. A real host serves it.
- `preview` also serves files from a folder next to `out/site/` whose name starts with `site`, at `/..%2fsite-old%2fx.txt`.
- After a change to `vite.config.ts`, dev no longer refreshes pages. `wireLiveReload` in `internal/dev-server.ts` stays
  attached to the file watcher that Vite has replaced.
- With two dev servers running, the second one doesn't refresh its pages, because both use port 24678.
- A missing `/asset-root/` image leaves dev stuck on the error until it's restarted.

## Missing

- Headings in markdown have no ids. To link to one, a site has to split its `.md` file around the heading. That's what the user
  docs say, and it's the part of them that test readers liked least.

## Messages

- `routeTo()` called directly in the shell fails with a message about pages that are being made, which doesn't help.
- `Packs: none` is printed for a site whose pack only has styles.
- Some errors tell the reader to see `goal.md`, which a site's developer doesn't have.

## The repo

- `package-lock.json` has Vite 8.0.16, which npm reports as a critical vulnerability, and three more packages reported as
  high. The tests pass with Vite 8.4.6. A new site isn't affected, because it gets its own Vite.
- "Go to definition" on a `.md` import doesn't lead to the `.md` file. `goal.md` says that it does.
- `site-anatomy.md` and `approach.md` say that a plain `npm install` stops with `EALLOWGIT` when the line for Hardkopy has
  changed. It doesn't if the line names a full commit id.
- `website/example/hello-world/package.json.md` says that `allowScripts` lists the packages that may run scripts. npm 12.2.3
  runs Hardkopy's script anyway, and the list only affects a warning.
- `website/doc/src/md-vocabulary.tsx` says that `useHighlight` doesn't work directly in the vocabulary. It does.
