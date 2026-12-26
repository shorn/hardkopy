# problems left in Hardkopy

The 24 problems that used to be on this list are fixed. These turned up on the way, and aren't. Each one was run with
node 26.15.1 and npm 12.2.3 on Linux.

Nothing says that something is wrong:

- A typed `src` isn't checked when there's no such file anywhere. A misspelt `<img src="/logo.svg">` goes out broken.
- A link that starts with a dot isn't checked when it's typed in TSX, or in an `md` template. In a `.md` file, it's
  checked.
- `${import.meta.env.BASE_URL}/logo.svg`, with a slash too many, is `//logo.svg` on a site without a folder. A browser
  takes that for another website named `logo.svg`.
- A page with the route `/pricing.html` ends up in the file `pricing.html.html`.
- A picture that Git LFS hasn't downloaded goes out broken, because the build takes the small text file that Git has in
  its place.
- If `vite.config.ts` sets `publicDir`, dev uses that folder, and the build still copies `public/`.
- An `md` template with text right behind the backtick keeps the indentation of its other lines. If that is four spaces
  or more, markdown makes a code block of them.
- If two headings in markdown have the same words, the build renders their page three times, and publishes the third. A
  component that counts in a variable outside of itself, such as for "Figure 1", then starts at a higher number.
- A link can go to the wrong one of two headings with the same words, if its page doesn't show the heading itself. That
  can happen in a list of another page's headings, and in markdown that an island gets as HTML.
- Every React island on a page but the first gets a prefix for the ids that `useId` makes. A site that starts them with a
  `hydrateRoot` of its own has to pass the prefix on: `identifierPrefix: el.dataset.idPrefix`. If it doesn't, their
  labels can lead nowhere. `reactActivate` does it.
- An address from an import with `?url`, such as `./prices.csv?url`, isn't checked in the props of an island. The island
  works in dev, and can't find the file on the published site.

Something doesn't work that should:

- `preview` sends a PDF or a video as `application/octet-stream`, so a browser downloads the PDF. A real host sends the
  right type.
- A page can't preload a font, because nothing gives it the font's address.
- Two pasted SVGs with the same id in them, such as Illustrator's `Layer_1`, stop the build, even if nothing uses the id.
- A pack from an npm package only half works. In dev, it can't use React or another CommonJS package, unless
  `optimizeDeps.include` in `vite.config.ts` names what it imports. It can't have a stylesheet, unless
  `ssr.noExternal` names the package. And npm workspaces can put the package above the site's folder, where the build
  refuses it.
