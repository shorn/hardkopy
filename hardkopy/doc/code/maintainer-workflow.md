# Maintainer workflows

What to run, and in which order, when you maintain Hardkopy. To change only the
documentation site, and not Hardkopy, follow "Working on this site" in
[website/doc/readme.md](/website/doc/readme.md).

## Set up a machine

1. Install node 26, and then npm 12 with `npm install --global npm@12`. Node 26 comes
   with npm 11, and this repo's npm settings are for npm 12.
2. Install Docker, because the tests run in it.
3. Clone the repo.

## Test the code on your disk

Do this whenever the code on your disk is new to you: an LLM changed it, you unpacked a
branch, or you pulled `main`.

1. Run `npm install` at the top of the repo, then in `hardkopy/`, and then in
   `website/doc/`. The new code can need other packages than the old code did.
2. At the top of the repo:
   1. `npm run check`
   2. `npm test`, with Docker running
3. In `website/doc/`:
   1. `npm run link-hardkopy` compiles the Hardkopy on your disk, and makes the
      documentation site use it. Without this, the site uses an older Hardkopy from
      GitHub.
   2. `npm run check`
   3. `npm run preview` builds the site and serves it. Look at the pages under "Examples",
      because they use the most of Hardkopy.

If you change Hardkopy's code after that, start again from step 2.

## Deploy the documentation site

Do this after the code on your disk passes the tests above.

1. Commit and push your changes, if you have any.
2. In `website/doc/`, run `npm run update-hardkopy`. Then commit and push the new
   `package-lock.json`. The live site is built with the Hardkopy commit that this file
   names, so without this step it's built with an older Hardkopy.
3. On GitHub, open
   [Deploy the documentation site](https://github.com/shorn/hardkopy/actions/workflows/deploy-doc-site.yml)
   and choose "Run workflow". Leave the branch as `main`.
