# TypeScript source as a dependency: not for Hardkopy

- The aim was a standard way for one project to depend on another without
  publishing to the npm registry, where both are TypeScript-first: written
  in TypeScript, with no JavaScript kept as source.
  - Standard means each feature the approach relies on is used for the
    purpose its vendor gives it. A workaround built from flags and features
    that exist for something else is not standard.
  - Hardkopy, or HK, is the dependency in question: a small set of shims
    that make tsc, Vite and node compile a website to a static artifact.
  - A consumer is a project that depends on another. HK's first consumer is
    the website in the kopi repo, which is where HK lives today.
- The idea was a [git dependency](#terms) with
  [separate compilation](#terms), as Cargo and Go have. A consumer refers to
  a commit, tag or branch of HK's source, and HK is built from that source
  as its own [compilation unit](#terms), under its own settings.
- This research did not find a standard way for a TypeScript git
  dependency to be its own compilation unit.
  - npm has the git dependency, and Node has a flag that runs a
    dependency's TypeScript source. Those two made the idea look doable.
  - Node gives the flag's purpose as workspace packages in a monorepo, and
    local development. A git dependency is neither, so using the flag for
    one is a workaround.
  - By default, `tsc` compiles the dependency by
    [textual inclusion](#terms): as part of the consumer, under the consumer's
    settings.
  - TypeScript's separate compilation is a feature called project
    references. Its docs describe it between `tsconfig.json` files, and do
    not mention a dependency under `node_modules`.
  - The TypeScript team does not want `.ts` in the npm registry or imported
    from `node_modules`, and it asked Node to refuse to run it there.
- This file is input to the next search for an approach, under
  `/doc/ai/skill/approach-finding/skill.md`, and the basis for HK's lasting
  documentation of why HK does not work this way.
- The research was done on 2026-12-21 with Node v26.15.1, npm 12.2.3 and
  TypeScript 6.0.3. It read the docs of Node and npm, the TypeScript
  handbook's page on project references, two issues in Node's tracker, and
  the docs of Cargo and Go, and it ran one test. Each finding names its
  source. A statement under "the author's opinions" is the author's
  judgement and not a finding.

## conclusion

- HK is not taken as a dependency in TypeScript source form.
- The author does not expect any approach to a TypeScript source dependency
  with separate compilation to work for at least a few years.
  - A fix has to be designed across Node, npm and TypeScript together, and
    that is not possible: the three have different goals.
  - Node, npm and ECMAScript focus on the short term, and the TypeScript
    team improves the ecosystem by guiding it slowly, not by a broad fix.

## findings

### npm, Node and TypeScript each do one part

- npm installs a git dependency from any git URL: "`<protocol>` is one of
  `git`, `git+ssh`, `git+http`, `git+https`, or `git+file`"
  ([npm docs](https://docs.npmjs.com/cli/v12/configuring-npm/package-json#git-urls-as-dependencies)).
- Node runs a dependency's TypeScript source, through a feature its docs
  name "type stripping in dependencies"
  ([Node docs](https://nodejs.org/docs/latest-v26.x/api/typescript.html#type-stripping-in-dependencies)).
  - Node refuses to run TypeScript under `node_modules`. The flag
    `--experimental-strip-private-modules` lifts the refusal for a package
    whose `package.json` says `"private": true`.
  - The docs limit the feature: "The limitation to private packages should
    never be lifted, as publishing packages with TypeScript sources is
    highly discouraged."
- `tsc`, the TypeScript compiler, checks the types. Neither feature
  involves it, and nothing joins the three into one design.

### by default, `tsc` compiles a source dependency by textual inclusion

- With no project references set up, when a consumer imports a dependency's
  `.ts` file, `tsc` checks the file as part of the consumer's compilation
  unit, under the consumer's `tsconfig.json`. The dependency's own
  `tsconfig.json` plays no part.
  - This rests on one test, on a copy of kopi's site with HK installed
    under `node_modules`. With `noUnusedLocals` and `noUnusedParameters`
    turned on in the site's `tsconfig.json`, `tsc` reported
    `node_modules/hardkopy/internal/routes.ts(111,23): error TS6133`. With
    the site's settings unchanged, `tsc` passed.
  - The site had `skipLibCheck` on, and that did not prevent the error.
- A package from the npm registry has separate compilation. Its author
  built it under their own settings, and a consumer's `tsc` reads only its
  [declaration files](#terms). This statement is from general knowledge and
  was not checked against a doc.
- TypeScript's separate compilation is project references: "Importing
  modules from a referenced project will instead load its output
  declaration file (.d.ts)"
  ([TypeScript handbook](https://www.typescriptlang.org/docs/handbook/project-references.html)).
  - The referenced project must turn on `composite` and `declaration`, so
    the consumer's type check builds the dependency's declaration files.
  - The handbook page describes a reference as a path to a `tsconfig.json`.
    It does not mention `node_modules` or `package.json`, so it gives no
    standard way to reference a git dependency.

### the TypeScript team's position

- The restriction in Node came from the TypeScript team: "Node added the
  “no type stripping in `node_modules`” restriction at the request of the
  TypeScript team"
  ([Node member](https://github.com/nodejs/node/issues/58429#issuecomment-3930979783)).
- The intent is to keep `.ts` out of the npm registry: "we don't want
  unstripped TS entry points in the registry. That friction is there on
  purpose"
  ([Ryan Cavanaugh](https://github.com/nodejs/node/issues/57215#issuecomment-2689347639)).
- The team gives three reasons.
  - Speed: reading implementations in place of declaration files is
    "catastrophic from a performance and memory perspective"
    ([Cavanaugh](https://github.com/nodejs/node/issues/58429#issuecomment-4093533608)).
  - Settings: "It also matters what the code's tsconfig contains"
    ([Jake Bailey](https://github.com/nodejs/node/issues/58429#issuecomment-4103652092)).
  - Versions: "the .ts file in the registry might contain syntax that
    can't even be parsed"
    ([Cavanaugh](https://github.com/nodejs/node/issues/57215#issuecomment-2689465658)).
- The team sees no way to support packages that ship `.ts` without
  declaration files, and may forbid importing `.ts` from `node_modules`.
  Both quotes are from the comment linked under "Speed".
  - "We've analyzed how we might handle this situation dozens of times and
    are confident there isn't really a performant solution to a world where
    everyone publishes full .ts files with no .d.ts."
  - "Our most likely response to this flag shipping would be to introduce a
    hard error in TS to ever import a .ts file from node_modules". Node's
    flag has shipped since, for private packages.

### Cargo and Go have separate compilation for a source dependency

- A Cargo git dependency is source, at a `rev`, a `tag` or a `branch`:
  "Cargo fetches the git repository at that location"
  ([Cargo docs](https://doc.rust-lang.org/cargo/reference/specifying-dependencies.html#specifying-dependencies-from-git-repositories)).
  Cargo is the build tool and package manager of the Rust language.
- Each Cargo dependency is a compilation unit: "A crate is a unit of
  compilation and linking, as well as versioning, distribution, and runtime
  loading"
  ([Rust reference](https://doc.rust-lang.org/reference/crates-and-source-files.html)).
- Each crate has its own settings.
  - Language version: "each crate can decide when to migrate to a new
    edition independently"
    ([edition guide](https://doc.rust-lang.org/edition-guide/editions/index.html)).
  - Strictness: "Cargo only applies these to the current package and not to
    dependencies"
    ([Cargo docs](https://doc.rust-lang.org/cargo/reference/manifest.html#the-lints-section)).
  - The exception is the build profile, such as the optimisation level,
    which comes from the consumer: "Profile settings defined in dependencies
    will be ignored"
    ([Cargo docs](https://doc.rust-lang.org/cargo/reference/profiles.html)).
- Go does the same, from five version control systems and not only git:
  "Modules may be downloaded directly from version control repositories"
  ([Go docs](https://go.dev/ref/mod#vcs)). Each dependency keeps its own
  language version: "For packages within the module, the compiler rejects
  use of language features introduced after the version specified by the go
  directive" ([Go docs](https://go.dev/ref/mod#go-mod-file-go)).

## the author's opinions

- A dependency that `tsc` compiles as part of the consumer is useless for
  composing software from dependencies. Every compilation unit needs its
  own build settings, this is as true in any decent sized monorepo as much as
  across repos.
- Tying a dependency to its consumer's `tsc` settings works only for a
  trivial or poorly managed project.
- npm's git dependency looked like separate compilation, because a package
  from the npm registry has separate compilation.
- The TypeScript team is professional, and its reasoning makes sense.
  - Its interest is a package that holds built JavaScript in
    `node_modules`, so that any TypeScript or JavaScript consumer can use
    it. That is inferred from what TypeScript is for and how the team
    behaves.
  - It does not want to support a TypeScript source dependency for now.
  - A proper fix means designing across Node, npm and TypeScript. That is
    not the TypeScript team's job, and it could not take the job on
    politically.
- The Node team adds a feature when enough users ask for it, without
  understanding typing, compilation units, modularity or large-scale
  development. Type stripping in dependencies is one such feature.
- Node and JavaScript have no notion of compatibility between versions of
  source code, of `tsc` or of Node. People find the combinations that work
  by trial, and patch around the rest.

## not checked

- The finding that `tsc` compiles a source dependency by textual inclusion
  by default rests on the one test above, with two compiler options, in one
  project.
- Nobody tested project references, in a monorepo or on a dependency under
  `node_modules`.
  - So the opinion that Node's feature is useless inside a monorepo is not
    tested.
  - Project references on a dependency under `node_modules` might run. That
    use would still not be standard, because the handbook does not describe
    it.
- The research read one page of TypeScript's docs. A standard way that is
  described somewhere else would have been missed.

## terms

- A git dependency is a dependency named by a reference to a git repo and a
  commit, tag or branch, which the tool fetches as source. Cargo and npm
  use the name. The general name is VCS dependency, for "version control
  system" ([pip docs](https://pip.pypa.io/en/stable/topics/vcs-support/)).
- A compilation unit is the source that a compiler processes in one run,
  under one set of settings
  ([Wikipedia](https://en.wikipedia.org/wiki/Translation_unit_(programming))).
- Separate compilation means each compilation unit is compiled on its own,
  under its own settings, against the interfaces of the units it uses. The
  term is the title of a section of the
  [Ada standard](http://www.ada-auth.org/standards/22rm/html/RM-10-1.html).
- Textual inclusion means a compiler takes another unit's source into the
  including compilation unit, so the including unit's settings apply to it.
  It is how C's `#include` works: "#include directives are treated as
  textual inclusion by the preprocessor, and are therefore subject to any
  active macro definitions at the time of inclusion"
  ([Clang docs](https://clang.llvm.org/docs/Modules.html)).
- A declaration file is a `.d.ts` file. It holds the types of a TypeScript
  package without the implementation, and it is the package's interface.
