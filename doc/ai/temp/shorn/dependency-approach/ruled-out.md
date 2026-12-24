# dependency approach: what is ruled out

For the next session that searches for how a consumer depends on Hardkopy
(HK).

- [approach-prompt.md](./approach-prompt.md) is the request. It defines
  "HK" and "consumer".
- No approach is chosen. This file lists the approaches that are ruled
  out, each with its reason.

## ruled out

- Publishing HK to the npm registry. approach-prompt.md settles this: the
  author does not want to deal with publishing there.
- A git submodule that holds HK inside the consumer. The author avoids git
  features that are edge cases. Submodules draw a lot of complaints, and
  they seem to work properly only on Linux and Unix, while the author
  develops on Windows. The author says this is not a good reason, and none
  of it was checked. No session proposes a submodule again.
- A local path as the dependency a consumer commits. A local path is npm's
  term for a dependency line whose value is a folder on disk
  ([npm docs](https://docs.npmjs.com/cli/v12/configuring-npm/package-json#local-paths)).
  - A local path names no commit. So every dev and the CI job would have to
    clone the right commit of HK into that folder before the consumer's
    build.
  - npm's docs give its purpose as "local offline development and creating
    tests that require npm installing where you don't want to hit an
    external server".
  - A local install is a different npm term. It means installing into the
    consumer's own `node_modules`, as opposed to a global install, and it is
    npm's default
    ([npm docs](https://docs.npmjs.com/cli/v12/configuring-npm/folders#tldr)).
- HK as a git dependency in TypeScript source form, run through Node's
  `--experimental-strip-private-modules` flag and compiled by `tsc` as part
  of the consumer.
  - A git dependency is a dependency that names HK's git repo and a commit,
    tag or branch in the consumer's `package.json`.
  - The approach is not standard. Node gives the flag's purpose as
    workspace packages in a monorepo, and local development. A git
    dependency is neither.
  - By default, `tsc` checks HK's source under the consumer's settings and
    not under HK's own. So HK is not a compilation unit of its own.
  - The TypeScript team does not want `.ts` imported from `node_modules`,
    and has said it may make that an error.
  - [investigation.md](../type-stripping/investigation.md) has the research
    behind these points, with its sources, the meaning of "standard", and
    what was not checked.

## not ruled out, and not explored

- Whether TypeScript's project references give a standard way for a
  TypeScript git dependency to be its own compilation unit. Nobody has
  looked into it. investigation.md says what little is known.

## how the author works

- The author references a tag or a branch, and not usually a commit id.
- The author edits `package.json` by hand, never through an npm command.
- The author runs npm scripts as `npm run <name>`, usually from the IDE.
- The author works on HK with one or more sites as test beds, and wants
  that to be quick.
