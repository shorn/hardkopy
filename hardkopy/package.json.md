# `imports`

So the tests run the source, not `dist/`.

# `devDependencies`

- These are the tools that test and lint Hardkopy, and the packages that only its
  tests use. They aren't in the `package.json` at the top of the repo, because a
  consumer-project that installs Hardkopy would then get them too.
- What Hardkopy itself needs is only listed at the top. Node looks there for
  whatever it doesn't find here, and [.npmrc](./.npmrc) keeps second copies out.
- `eslint-import-resolver-node` is listed because `eslint-plugin-import` loads it
  from here. [.npmrc](./.npmrc) hides every package that isn't listed.
