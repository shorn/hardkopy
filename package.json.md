# `engines`

- We ask for node 26 because it's the current long-term support (LTS) version.
- There's no `npm` line, because npm 11 comes with node 26 and we don't want to
  force anyone to upgrade. But npm 12 is the only version we test with and care
  about, and all npm settings assume its defaults and behaviour.
- We don't spend time on older versions of node or npm.

# `files`

- These are what npm copies into a consumer-project, which is a project that
  depends on Hardkopy. The consumer-project runs `dist`, and the source is only
  there so that "go to definition" can open it.
- The source folders are listed one by one, because `hardkopy/` also has the docs,
  the tests and the test tools in it, and a consumer-project doesn't need those.

# `scripts`

- `lint` and `test:host` only start the script of the same name in
  `hardkopy/package.json`, because the tools they need are installed there.
- The `--` at the end of `test:host` passes arguments on, as in
  `npm run test:host -- --ui`.

# `peerDependencies` and `devDependencies`

- A tool that tests or lints Hardkopy must not be listed here, because npm
  installs all of these packages on every machine that installs Hardkopy. The
  tools are in [hardkopy/package.json](./hardkopy/package.json).
- `react`, `react-dom` and `vite` don't need a second line in
  `devDependencies`, because npm installs peer dependencies too.
