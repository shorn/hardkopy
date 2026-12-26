# `scripts`

- `npm run build` builds the HTML. It runs [script/build.ts](./script/build.ts),
  which calls Hardkopy.
- `npm run check` looks for type errors. The build doesn't look for them, so it can
  succeed when there are some.

# `devDependencies`

- `hardkopy` comes from GitHub and not from the npm registry, on purpose. It means
  you can switch to your own fork just by changing this file. npm compiles it on your
  machine as part of `npm install`.
- Hardkopy has no copy of its own of `vite`, `react` and `react-dom`, and uses the
  ones that the consumer-project installs. Vite loads the consumer-project's `.tsx`
  files, and React turns them into HTML.

# `allowScripts`

- This lists the packages that npm may run scripts from during `npm install`.
  Hardkopy has one such script, which is the one that compiles it.
- npm 12.2.3 runs that script even without this. But then it prints a warning that
  says it didn't.
