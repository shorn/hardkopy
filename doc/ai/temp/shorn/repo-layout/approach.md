# approach: HK's test and lint tools get their own package.json

- A consumer is a project that installs Hardkopy (HK), such as kopi's site. npm
  compiles HK on the consumer's machine. To do that, it first installs everything
  that the `package.json` at the top of HK's repo lists.
- Today, that includes HK's test and lint tools. This approach moves them to a
  second `package.json`, which npm doesn't read on the consumer's machine.
- The author accepted it on 2026-12-23. This file is for the session that makes the
  change, and `/doc/ai/skill/plan-writing/skill.md` says how to act on it.
- HK's move into this repo is in the working tree, and isn't committed.
  [plan.md](../hardkopy-port/plan.md) and
  [handover.md](../hardkopy-port/handover.md) are about that move, and still hold.

## the layout

```
package.json          what HK needs to run and to compile
package-lock.json
tsconfig.json         the compile settings
dist/                 compiled HK, not committed
hardkopy/             HK's source and tests
  package.json        HK's test and lint tools
  package-lock.json
  .npmrc              two npm settings, for the tools
```

- A consumer doesn't get HK's test and lint tools. If one of those tools can't be
  installed, HK still can.
- No test has to change. `hardkopy/package.json` already exists, because it says where
  import names such as `#hardkopy/internal/bundle.ts` lead. It keeps doing that.
- No package is listed twice. `react`, `react-dom` and `vite` are in the top file
  twice today, under `peerDependencies` and `devDependencies`. The first is enough,
  because npm installs those too.
- The author can check the result by reading the two files. The top one has no test
  or lint tool in it, and no package is in both.

## decisions

- The two `package.json` files are separate npm projects. An npm workspace would join
  them, and save the developer an install. But a consumer's npm looks at workspaces
  too, and [findings.md](./findings.md) says how that went wrong.
- `hardkopy/.npmrc` has two settings. Without them, npm puts other versions of HK's
  own packages beside the tools, such as a newer `vite`, and HK's source and tests
  use those.
  - [`omit=peer`](https://docs.npmjs.com/cli/v12/using-npm/config#omit) stops npm
    from adding packages that a tool expects to find beside it, such as `vite`. Node
    then finds HK's own copy, at the top of the repo.
  - [`install-strategy=linked`](https://docs.npmjs.com/cli/v12/using-npm/config#install-strategy)
    hides the packages that the tools bring along, so HK can't use one by accident.
    npm's docs recommend it to package authors.
- The author has two rules for npm settings. A setting has to be used for what it's
  meant for. And it has to go in a repo, HK's or the consumer's, and not in
  somebody's home folder.
- There's one exception, which the author accepts. Some companies have their own
  server for npm packages, which needs a token. A consumer there needs that token in
  the home folder, or HK can't be installed. HK's readme might say so one day, but
  that isn't part of this work.

## what it costs

- The developer is whoever works on HK itself. After cloning HK, the developer runs
  `npm install` twice: at the top, and in `hardkopy/`. After that, only the folder
  whose `package.json` changed needs it again. HK's test container has to install
  both too.
- The consumer pays nothing for this layout. It does pay for compiling HK, and
  [dependency-approach/approach.md](../dependency-approach/approach.md) says how, and
  what the consumer has to set up.

## what's been tested

- A made-up package with this layout meets every point under "an answer works if" in
  [approach-prompt.md](./approach-prompt.md), except that nobody has opened it in an
  editor. It was installed from a local stand-in for GitHub.
- A copy of HK with this layout could be installed, on Windows. It got the same
  versions of `react`, `react-dom`, `vite` and `typescript` as HK has now. That copy
  wasn't compiled, tested, linted or type-checked.
- Nobody has tried the real GitHub, or IDEA.

## how done is checked

- HK's 92 tests pass in the test container, and no test was changed. The container
  has no `dist/`, which shows that the tests run the source.
- Lint and the type-check pass.
- A copy of kopi's site installs HK from git, and builds the same 58 files as kopi's
  site does with its own HK.
- That install still works after a tool that doesn't exist is added to
  `hardkopy/package.json`, and npm doesn't download any of HK's tools.
- HK's docs match the new layout, and what a consumer has to set up. Today,
  `hardkopy/doc/design/site-anatomy.md` still tells a site to use `allow-git=all`.
- After the author has pushed the change, the copy of kopi's site can also install HK
  from the real GitHub.

## out of scope

- Any change to the kopi repo.
- HK's documentation site, which plan.md covers.

## traps

- Playwright's config file has to move into `hardkopy/`, because Playwright is only
  installed there. It then has to be left out of the compile, like the tests. If it
  isn't, HK still compiles for the developer, who has Playwright, but a consumer's
  install fails. The same happens if HK's source imports a tool by mistake.
  - Installing only the top of the repo, in a fresh copy, shows both mistakes, because
    that's what a consumer's machine does. Nobody has tried this yet.
- Without the two settings in `hardkopy/.npmrc`, tests can pass on a version that no
  consumer gets, and nothing warns about it. The made-up package's tests passed on
  `preact` 11.3.0, although the package asks for `^10.29.0`.

## what can be reused

These files are in `.local/`, which git ignores. They're a hint, and not the change.

- `git-dep/hk/` is the copy of HK with this layout. `git-dep/split.mjs` is the script
  that split its `package.json`. The copy's `Dockerfile.check` is meant for running
  HK's tests on it, and has never been built.
- `git-dep/folder/` is the made-up package.
- `git-dep/consumer/` has scripts that install a package from the stand-in for
  GitHub, and list what npm downloaded.
- `approach/lab/` is the stand-in for GitHub. Its `Dockerfile` says how to start it.

## working with the author

- The session may change this repo, now that the author has accepted the approach.
  The other rules under "what the session may do" in approach-prompt.md still hold.
  The author makes every commit and push.
- Write "the developer" or "the consumer", and not "you". The author couldn't tell
  who a list of costs was about.
- Answer a yes/no question first, and check the answer afterwards if it still needs
  it. The author stopped a session that did the checking first.
- Read a doc back as its reader before asking the author to read it, and say that it
  was done.
- handover.md has more on this.
