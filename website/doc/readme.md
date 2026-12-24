# Hardkopy's documentation site

Hardkopy's documentation, as a website that Hardkopy builds. The text is in the
`.md` files under [src/page/](./src/page/).

- The site is an npm project of its own, and doesn't use anything installed at
  the top of the repo. Run `npm install` here, and then `npm run dev`.
- It installs Hardkopy from GitHub, as any other site does, and not from the
  source in this repo. So the Hardkopy it uses is always an older commit than the
  site's own.
  - `npm run update-hardkopy` moves the site to the newest commit on Hardkopy's
    `main` branch.
  - To try a change to Hardkopy here before pushing it, link the local copy with
    `npm install --no-save ../..`.
    [Site anatomy](./src/page/design/site-anatomy/site-anatomy.md) has the details,
    under "Installing Hardkopy".
- To add a page, make a directory for it under `src/page/`, and add a row to
  [src/page-table.ts](./src/page-table.ts).
- A link from one page to another names the other page's directory, as in
  `[Rules](../rules/)`. The build then checks it, and it also works on GitHub.
- A link to a heading isn't possible, because Hardkopy doesn't give headings an
  id. The build refuses such a link.
