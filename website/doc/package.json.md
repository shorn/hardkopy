# `scripts`

- `update-hardkopy` installs the latest commit on GitHub of the branch or tag that
  `package.json` names for Hardkopy, and writes that commit to `package-lock.json`.
- `link-hardkopy` makes this site use the Hardkopy in this repo, with your local
  changes, and not the one that `package.json` names.
  - It compiles Hardkopy, and then makes `node_modules/hardkopy` a link to the top of
    the repo. `package.json` and `package-lock.json` stay the same.
  - Run it again after you change Hardkopy's code, because the site uses the compiled
    copy.
  - To go back to the Hardkopy in `package-lock.json`, run `npm install`.
  - npm warns that it blocked `prepare: tsc`. That's fine, because the script has
    already compiled Hardkopy by then.
