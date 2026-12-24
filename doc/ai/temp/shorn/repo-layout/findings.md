# findings: TypeScript packages as git dependencies

For [approach-prompt.md](./approach-prompt.md). Tested with Node 26.15.1 and npm
12.2.3.

## what npm does

- If the package has a `prepare` script, npm installs its `dependencies` and
  `devDependencies`, and then runs the script
  ([npm docs](https://docs.npmjs.com/cli/v12/using-npm/scripts)). That's how a
  TypeScript package gets compiled.
- A made-up package that listed a test tool which doesn't exist couldn't be
  installed. npm stopped with "git dep preparation failed". Putting `omit=dev` in
  the package's `.npmrc` made no difference.
- The same package did install once its `prepare` script was removed and the
  compiled file was put in the repo. npm then ignores the `devDependencies`
  ([npm docs](https://docs.npmjs.com/cli/v12/configuring-npm/package-json#git-urls-as-dependencies)).
- npm has five kinds of dependency, and none of them means "only needed to compile"
  ([npm docs](https://docs.npmjs.com/cli/v12/configuring-npm/package-json)). Cargo
  has one, `[build-dependencies]`, separate from `[dev-dependencies]`
  ([Cargo docs](https://doc.rust-lang.org/cargo/reference/specifying-dependencies.html)).
- npm doesn't keep the compiled package. A clean install with `npm ci` compiled it
  again, for the same commit.
- For one real package, npm installed 332 packages to compile it. 120 would have
  been enough.

## what has been tried

- Two `package.json` files, one at the top of the repo for the consumer, and one in
  a folder for the developer. The consumer didn't get the tools. But the
  dependencies they shared had to be listed in both files. The compiled files ended
  up in the folder too, so the `package.json` at the top had to point into it, and
  the tests ran on compiled files.
- The package in a folder of the repo, installed from there with
  `#<commit id>::path:<folder>`. The consumer still got all the tools. The author
  also turned it down because npm doesn't document it.
- Only the test and lint tools in a folder, with their own `package.json`, so that the
  one at the top doesn't list them. The source is in that folder too, because Node
  doesn't let a `package.json` point import names such as `#src/x.ts` outside its own
  folder. The author accepted this, and [approach.md](./approach.md) describes it.
  - A consumer could install a made-up package like this from git, although one of the
    package's test tools doesn't exist. npm downloaded four packages: two to run it,
    and two to compile it.
  - Some tools expect to find another package beside them, which npm calls a peer
    dependency. In a separate folder, npm installs a second copy of that package, and
    it can be another version. On the developer's machine, the tests and the compile
    then used `preact` 11.3.0, although the package asked for `^10.29.0`, and nothing
    warned about it. For HK, it would be `vite` 8.4.5 in place of 8.0.16.
  - `omit=peer` in the folder's `.npmrc` leaves out those second copies. If a tool
    expects a package that isn't listed at the top, that package has to be listed
    with the tools. `vitest`, for example, needed `vite`.
  - `install-strategy=linked` in the same file hides the packages that the tools
    bring along, so the source can't use one of those by accident either.
- The same folder as an npm workspace. That's better for the developer: one install,
  one lock file, and no second copies. But npm also installs workspaces on the
  consumer's machine.
  - npm's docs say that `workspaces=false` makes npm "ignore workspaces altogether"
    ([npm docs](https://docs.npmjs.com/cli/v12/using-npm/config#workspaces)). With
    that in the package's `.npmrc`, npm didn't install the tools, but it still looked
    up any tool that wasn't in the lock file. A tool that doesn't exist stopped the
    consumer's install.
  - One test tool was downloaded anyway, because `preact` lists it as an optional
    peer dependency.
  - It needs npm to obey the `.npmrc` of a package that it fetched from git. npm's
    docs say that the file is for the project that npm is run in
    ([npm docs](https://docs.npmjs.com/cli/v12/configuring-npm/npmrc)).

## what a consumer's `.npmrc` changes

Consumers with different `.npmrc` files installed the made-up package from git. None
of this depends on where the package lists its test tools. It comes from npm compiling
the package on the consumer's machine.

- Without an `allow-git` line, npm 12 refuses to install the package.
- With `allow-git=root`, npm only allows git packages that the consumer lists itself.
  - A plain `npm install` fails after the consumer changes the package's tag.
    `npm update <package> --allow-git=all` installs the new one.
  - After that, `npm install` and `npm ci` work with `root`. That includes a fresh
    clone, and somebody who still has the old one installed.
- With `ignore-scripts=true`, npm reports success, but the package has no compiled
  files.
- With `min-release-age`, which refuses very new releases, npm still downloaded a
  TypeScript that was too new for the consumer's rule. The package's lock file picks
  that version.
- Some companies have their own server for packages, which needs a token. npm doesn't
  pass a token from the consumer's `.npmrc` to the install that compiles the package,
  so that install fails.
  - It fails as well if the `.npmrc` takes the token from an environment variable.
  - It works if the token is in the `.npmrc` in the home folder, which is where
    `npm login` puts it.
- `legacy-peer-deps=true`, `install-strategy=linked`, `omit=dev` and `omit=peer`
  caused no trouble. Neither did `strict-allow-scripts=true`, in a consumer that lists
  the package under `allowScripts`.

## what others do

- 30 well-known TypeScript projects were checked, and none of them compiles itself
  when it's installed from git. Nearly all of them publish to npm, so that doesn't
  prove much.
- [Playwright](https://github.com/microsoft/playwright/blob/main/tests/playwright-test/stable-test-runner/package.json),
  [VS Code](https://github.com/microsoft/vscode/blob/main/test/smoke/package.json) and
  [Node](https://github.com/nodejs/node/blob/main/tools/eslint/package.json) keep test
  or lint tools in a folder with its own `package.json`. Nobody checked why they do.
- Angular keeps compiled files in
  [separate git repos](https://github.com/angular/core-builds). The author doesn't
  want compiled files in git.
- SheetJS hands out its compiled package
  [from its own site](https://docs.sheetjs.com/docs/getting-started/installation/nodejs).
  The author doesn't want to run something like that.
