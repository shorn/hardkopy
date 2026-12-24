# Repo layout (dropped draft)

This draft was dropped on 2026-12-23. It's a workaround, written before anyone
had seen the problem that [approach-prompt.md](./approach-prompt.md) describes.

This replaces the decision in [plan.md](../hardkopy-port/plan.md) to put Hardkopy's (HK's)
`package.json` at the top of the repo.

HK goes in one folder, `hardkopy/`, along with everything needed to work on it.
npm can't install a package from a subfolder, so there also has to be a
`package.json` at the top of the repo. It's only there so that sites can
install HK.

```
package.json         lets a site install HK
package-lock.json
website/doc/         the documentation site, not written yet
hardkopy/
  package.json       for working on HK
  package-lock.json
  tsconfig.json, eslint.config.js, playwright.config.ts, Dockerfile
  browser/, build-library/, declaration/, internal/, tooling/
  test/, doc/
  dist/              compiled HK, not committed
```

## Working on HK

You do all your work on HK in `hardkopy/`.

## Downside

- 14 packages have to be listed in both `package.json` files. npm needs them to
  install HK in a site, and it only reads the top file.
- To upgrade one of them, you change both files and run `npm install` in both
  folders. HK's `check` script will fail if the files don't match.

## Other ways to do it

- Have no `package.json` at the top. A site can name a subfolder when it lists
  HK, but npm ignores that and installs the whole repo, without an error.
- Have the top `package.json` run `npm install` in `hardkopy/`. This works, but
  npm takes 37 seconds to get HK ready for a site, rather than 6.
- List each package in only one of the two files. You'd then have to run
  `npm install` in both folders before you could work on HK.

## Tested

I set up a copy of HK like this. All 92 of its tests pass, and a copy of kopi's
site builds the same 58 files as it does now. I haven't installed it from
GitHub, because it has to be pushed first.
