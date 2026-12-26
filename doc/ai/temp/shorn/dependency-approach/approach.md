# dependency approach: npm builds Hardkopy from its git repo

This file explains how a consumer depends on Hardkopy (HK) once HK is in its
own repo. The author accepted this approach on 2026-12-22.
[approach-prompt.md](./approach-prompt.md) has the request, and defines "HK"
and "consumer".

## how it works

HK's repo holds TypeScript source. A consumer's `package.json` names HK's
repo, and a tag, branch or commit id in it. npm fetches that commit and
compiles it during `npm install`.

For example, this makes a change to HK and brings it into the kopi site:

1. In HK, commit the change, tag the commit `image-fix`, and push both.
2. In the site, change the HK line in `package.json` to that tag, and run the
   site's `update-hardkopy` script. It can be run from IDEA.
3. npm looks up the tag in HK's repo, and fetches that commit into a
   temporary folder.
4. npm installs HK's dependencies there, including HK's version of
   TypeScript, and runs `tsc` with HK's `tsconfig.json`.
5. npm copies the compiled JavaScript and type declarations into the site's
   `node_modules/hardkopy`, and records the commit id in the site's
   `package-lock.json`.

Steps 1 and 2 are done by hand, and npm does the rest.

npm calls this a git dependency, and
[documents it](https://docs.npmjs.com/cli/v12/configuring-npm/package-json#git-urls-as-dependencies).
approach-prompt.md says the ecosystem doesn't support a git dependency in the
style of Go or Cargo. That is true for a dependency that stays TypeScript in
`node_modules`. npm does support one that it compiles to JavaScript during the
install.

## what goes in each project

HK's `package.json` includes these lines:

```json
{
  "name": "hardkopy",
  "version": "0.0.0",
  "private": true,
  "files": [
    "dist"
  ],
  "scripts": {
    "prepare": "tsc"
  }
}
```

- `version` stays at `0.0.0`. The section "why HK has no version numbers"
  gives the reasons.
- `prepare` is the script that npm runs to build a git dependency.
- `files` is what npm copies into the consumer. `dist` holds the compiled
  output.
- `private` stops HK being published to the npm registry by accident.
- HK's test and lint tools aren't listed in this file, so that a consumer doesn't
  get them. [repo-layout/approach.md](../repo-layout/approach.md) says where they
  are listed.

HK should also give consumers its `.ts` files, only for reading. "Go to
definition" in a consumer can then open HK's real source, even for someone who
never cloned HK. This is how to do it, and it has not been tested yet:

- Turn on [`declarationMap`](https://www.typescriptlang.org/tsconfig/#declarationMap)
  in HK's `tsconfig.json`. `tsc` then writes a `.d.ts.map` file beside each
  `.d.ts` file, which tells an editor where each type is in the `.ts` file.
- Add HK's source folders to `files`, because the editor needs the `.ts` files
  to open.
- A consumer still never compiles those files. HK's `package.json` has an
  `exports` section, which only lets a consumer import from `dist`.
- VS Code follows `.d.ts.map` files. Whether IDEA does has not been checked.

A consumer's `package.json` includes these lines:

```json
{
  "scripts": {
    "update-hardkopy": "npm update hardkopy --allow-git=all"
  },
  "devDependencies": {
    "hardkopy": "github:shorn/hardkopy#image-fix"
  },
  "allowScripts": {
    "github:shorn/hardkopy": true
  }
}
```

A consumer's `.npmrc` has one line:

```ini
allow-git=root
```

- The part after `#` is a tag, branch or commit id in HK's repo. To use a
  fork of HK, name the fork's repo on both lines.
- `update-hardkopy` installs the HK that the consumer names: the new tag after the
  line was changed, or the newest commit when the line names a branch. Its name
  also tells a reader that HK isn't a normal package.
- A consumer needs both `allow-git` and `allowScripts`, because npm 12 makes
  two checks, one after the other.
  - First npm reads the HK line, and sees that it points at a git repo.
    `allow-git` says whether npm may fetch anything from git at all. Without
    it, the install stops there with an error.
  - Then npm fetches HK, and finds the `prepare` script that compiles it.
    `allowScripts` says whose scripts npm may run, package by package. It
    covers packages from the npm registry too, because install scripts are a
    common way for a bad package to run its code on your machine.
  - In testing, npm compiled HK without the `allowScripts` entry, and only
    warned that it had blocked the script. Keep the entry anyway: npm says it
    blocks these scripts, so a later version may really do it.
- `allow-git=root` only allows the git packages that the consumer itself lists.
  `allow-git=all` would also let the consumer's other packages pull in code from
  git, which npm allowed by default before version 12.
  - With `root`, npm refuses a plain `npm install` after the tag is changed. That
    looks like an npm bug, and
    [another project reports it too](https://github.com/SebiShepherd/wavingui/issues/39).
  - So `update-hardkopy` allows `all`, for that one command. npm's docs describe
    [opting in per command](https://docs.npmjs.com/cli/v12/using-npm/config#allow-git).
  - After that, `npm install` and `npm ci` work with `root`. That was tested with a
    made-up package, also in a fresh clone, and for somebody who pulls the change
    and still has the old HK installed.
- Code in the consumer imports HK like any other package:
  `import { build } from 'hardkopy/tooling/build'`.

## changing which HK a consumer uses

- For another tag or commit id, change the HK line in `package.json` and run the
  `update-hardkopy` script. A plain `npm install` stops with an error there,
  unless the line names a commit by its full id.
- A consumer that names a branch doesn't follow it by itself.
  `package-lock.json` keeps the consumer on the commit it installed, until
  the `update-hardkopy` script moves it to the branch's newest commit.

## why HK has no version numbers

The author opted out of npm's version numbers for HK, for these reasons:

- Version numbers that are kept by hand in source get out of sync across
  commits, branches, tags and forks. Keeping them right is a redundant
  maintenance burden.
- Git already names the code. A commit id, tag, branch or fork says which HK
  a consumer uses, and `package-lock.json` records the exact commit.
- The author finds npm's semantic versioning rigid, inflexible and somewhat
  amateurish. This reason is the author's personal opinion.

npm's docs say that `version` is optional for a package that isn't published.
Version numbers are still npm's usual way to tell packages apart, so opting
out has a real downside: npm can leave the wrong HK installed, and give no
warning.

- npm normally goes by the commit id. Once another tool has written into
  `node_modules`, which Vite does, npm goes by the version number. Every HK
  says `0.0.0`, so npm can't tell them apart.
- For example, kopi's `main` branch uses HK tag `a`, and another kopi branch
  uses HK tag `b`. Running `git switch` to the other branch changes
  `package.json` to ask for `b`, but `node_modules` still holds `a`.
  `npm install` can then print "up to date" and leave `a` there, and the site
  builds with the wrong HK.
- A `git pull` can do the same on a machine that has an older HK installed. A
  fresh clone is safe, because nothing is installed there yet.
- CI should always run `npm ci`. It is safe even when the CI job restores a
  cached `node_modules`, because it deletes that folder before it installs.
  With `npm install`, the cached folder can hold an older HK, and the trap is
  the same.
- The fix is to delete `node_modules` and install again. `npm ci` does both.
- The author doesn't usually work in a way that triggers this. Someone who
  often switches branches should weigh it, and could give each HK release its
  own version number instead. npm can then tell the releases apart, and a
  consumer asks for one with `#semver:0.2.0`.

## how it meets the request

- HK is compiled on its own. The consumer never compiles HK's source, and HK's
  build never sees the consumer's files, so neither project's compiler
  settings affect the other.
- A consumer gets HK's full types. For each source file, HK's `tsc` writes a
  `.js` file that holds the code and a `.d.ts` file that holds the types, and
  npm copies both into `node_modules/hardkopy/dist`.
  - For example, when a site calls HK's `build` function, Node runs
    `build.js`, but the site's `tsc` and IDEA read `build.d.ts`. Leaving out a
    required option is a compile error in the site.
  - The site's `tsc` doesn't check the code inside HK again. HK's own build
    already did that, with HK's settings.
  - "Go to definition" lands on the `.d.ts` file, unless HK gives consumers
    its `.ts` files as described in "what goes in each project".
- HK's `.d.ts` files don't tie a consumer to one TypeScript version. They gave
  no errors with five versions, from 5.2 to a 7.2 pre-release, with strict and
  loose settings.
- Every npm feature here is used for what npm documents it for.
- The environment only has to provide a git repo. If it has its own registry,
  HK could be published there later, but a registry needs a new version
  number each time.

## working on HK with a site as the test bed

- `npm install --no-save ../hardkopy` links a local HK folder into the site,
  without changing the site's `package.json` or `package-lock.json`. A plain
  `npm install` removes the link.
- With `tsc --watch` running in HK, an edit showed up on the site's page in
  about a third of a second.

## what it costs

- A fresh install takes about 10 seconds longer, because npm compiles HK.
- A consumer can't install with `--ignore-scripts`, or with `ignore-scripts=true`
  in its `.npmrc`. npm skips HK's build, reports success, and leaves HK without
  any code.
- A consumer can refuse very new releases with `min-release-age` in its `.npmrc`,
  but that doesn't cover the packages that compile HK. HK's lock file picks those.
- Some companies have their own server for npm packages, which needs a token. A
  consumer there needs the token in the `.npmrc` in the home folder, because npm
  doesn't pass one from the project's `.npmrc` to the install that compiles HK.
  The author accepts this limit.
- `package-lock.json` records which commit of HK to build, but not a hash of
  the result. So npm's build of HK is trusted, and nothing checks it.

## moving HK out of kopi

- The move is right if the kopi site builds to exactly the same files as
  before, and HK's own tests still pass unchanged.
- This was tried with copies of HK and the site. All 58 built files were
  identical, and HK's tests passed. HK needed small edits in three files.

## what has not been tested

- The real GitHub, and CI. A local git repo on the author's Windows machine stood
  in for GitHub, and later a server in a Linux container.
- HK with a version number that really never changes. The HK commits used in
  the tests were numbered `0.1.0` and `0.2.0`, so one copy's number was edited
  to match the other's. That was enough to reproduce the wrong HK being left
  installed, and to test that `update-hardkopy` works.
- Deleting `node_modules`, or running `npm ci`, to get the right HK back.
- A consumer that names a commit id or a fork.
- Linking a local HK folder into a site that gets HK from git. It was tried
  in a site that had HK from a packed file.
- Giving consumers HK's `.ts` files, so that "go to definition" opens them.

## why not something else

- TypeScript project references, which [ruled-out.md](./ruled-out.md) lists
  as unexplored, can compile HK inside `node_modules`. But every consumer
  would have to run that compile itself after each install, with its own
  TypeScript version. TypeScript's handbook doesn't describe using them there.
- HK could be a packed file that consumers download by URL, which needs no
  build at install time. But the author would have to build and upload that
  file for every change. This is the fallback if building from git causes
  trouble.
