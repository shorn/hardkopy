# approach prompt: how a consumer depends on Hardkopy

For the session that finds the approach, under
`/doc/ai/skill/approach-finding/skill.md`.

## how to read this file

- Three things limit which approach can be chosen: the sections "what is
  settled" and "what the approach must meet", and the file
  [ruled-out.md](./ruled-out.md).
- Everything else this file says the author wants is a leaning. A leaning
  weighs when approaches are compared, and rules no approach out.

## terms

- Hardkopy, or HK, is a small set of shims that make tsc, Vite and node
  compile a website to a static artifact. Its readme says more.
  - HK lives today in the kopi repo, at `website/kopi.cloud/hardkopi/`. The
    kopi repo is checked out beside this one.
  - HK is to move into this repo, which is public on GitHub as
    https://github.com/shorn/hardkopy.
- A consumer is a project that uses HK as a dependency.
  - The approach is chosen for projects the author works on.
  - Other people may use HK as it is, under its license. The author does
    not care whether they do, and takes on no support for them: the author
    does not want an open-source maintainer's job.
  - Other people's use cases weigh little against the author's own. The
    author does not want to spend much effort on them, because that effort
    would come out of kopi and out of opening up HK.

## the decision

- The author has to decide how a consumer takes HK as a dependency once HK
  is in its own repo.
- The author wants the decision made before any attempt to move HK out of
  kopi.

## the wider purpose

- The author is using HK to find out whether the approach is feasible in
  general, and not only for HK.
- The author wants a professional way to manage dependencies at small
  scale that does not bring entanglements, assumptions and implications
  with it.
  - The problems listed under "what is wrong with the npm registry, for
    the author" are the ones the author has named so far.
- An environment is wherever the author is working: on their own projects,
  or at a company, a university or a charity.
  - basically, any non-enterprise type environment that may have less than ideal
    packaging policies/architecture/infrasructure.
- The approach should not depend on the packaging setup of the environment
  it is used in.
  - The author expects the setup in almost every environment to be
    half-done or missing. The author does not want to have to change or
    fix an environment's policies before sharing code between projects
    there.
  - Where an environment has a real packaging ecosystem, with real
    products and supply-chain security, the author would take part in it.
- The author had one more thought in passing, and has not weighed it: a
  project that uses the approach might later move to an environment's
  proper dependency management with little work. Whether that holds would
  have to be checked for each approach.

## what the pass ends with

- The pass ends when the author accepts one approach to the decision.
  `/doc/ai/skill/approach-finding/skill.md` says what an approach is.

## what is settled

- HK is not published to the npm registry. The author does not want to
  deal with publishing there.

## what the approach must meet

- The approach is standard: each feature it relies on is used for the
  purpose its vendor gives it.
  - A workaround built from flags and features that exist for something
    else is not standard "enough", it's likely to become a maintenance burden
    with no prepared migration path away.
  - The author wants an approach that developers and LLMs understand, and
    that a vendor would not change without notice and a migration path.
- The standard limit applies HK's own principle of leaning on the
  ecosystem in place of inventing a method.
  - Leaning on the ecosystem does not mean doing things the way the
    community does them, which is often amateurish and poor.
  - It means using the standard tools the way they are intended, to do a
    thing professionally that the community has not realised is easily
    possible.
  - Sometimes the professional way is not possible, because the ecosystem
    does not support it. A git dependency in the style of Go or Cargo is an
    example.
- HK is its own compilation unit, with its own build settings. A
  compilation unit is the source that a compiler processes in one run,
  under one set of settings.
  - A consumer's compiler settings must not apply to HK's source, and HK's
    must not apply to a consumer's.
  - A cost that an approach puts on a consumer is not a detail. An approach
    that binds a consumer's settings to HK's is not acceptable.

## what is ruled out

- [ruled-out.md](./ruled-out.md) lists the approaches that are closed,
  each with its reason. Read it before proposing anything.
- The same file names one route that is open and unexplored, and says how
  the author works with npm from day to day.

## what is wrong with the npm registry, for the author

- "npm" in this section means the registry, and publishing to it.
  - The author thinks they do not object to the npm tool or to the package
    format: `package.json`, `node_modules` and `npm install`. The author
    has not thought this through.
- The primary reason is that publishing to the registry is a pain and
  wastes the author's time.
  - Publishing brings policies, identification and MFA.
  - The author sees these as "professional looking" measures, implemented
    by people who lack the experience and the ability to do them well.
  - The author's evidence is Node.js and npm as products, and the history
    of npm as a service.
- npm is not aimed at an individual, or even at a company, so it does not
  fit the small scale the author is interested in.
- npm started as an amateur project that did not consider security or
  scalability, and the author thinks it never grew out of that.

## what the author prefers

- TypeScript to TypeScript is the main case. HK is written in TypeScript,
  and so are the consumers the author cares most about. The author never
  writes JavaScript as source.
- JavaScript is welcome as a target format, which is what a package holds
  in `node_modules`. A package built to JavaScript there also serves
  consumers written in JavaScript, in older and newer TypeScript versions,
  and in other languages that use `node_modules` the standard way.
- That is what standard approaches buy: support from every kind of
  consumer, and less maintenance when the platform changes. 
- Modern tooling and approaches. The author gave these examples, and said
  the list is not complete.
  - Modern Node flags that remove the need for a TypeScript runner.
  - The modern module system, with native aliases that Node and TypeScript
    both use.
  - What npm 12 offers for supply-chain security.
- A mechanism that is convenient for the author, both when working on HK
  and when upgrading HK in the author's own projects. The author leans
  this way.

## ideas the author has had

- These are ideas and not a shortlist. The approach does not have to be
  one of them. Nobody has checked any of them against the tools.
- The idea behind all of this is a dependency that is a reference to a
  commit, tag or branch of a repo, where the dependency is still compiled
  as its own unit. The author thinks the idea comes from Go or from Cargo,
  and has used neither.
- HK with a build step, installed by npm into the consumer's own
  `node_modules`.
- A git dependency that npm builds on the consumer when it installs. npm's
  docs describe this under
  [Git URLs as Dependencies](https://docs.npmjs.com/cli/v12/configuring-npm/package-json#git-urls-as-dependencies).
- Built output shared in place of source: committed to a branch or tag of
  HK's repo, or packed as a tarball that a consumer names by URL or by path.
- A registry that is not npm's, such as GitHub's or one the author hosts.
- A copy of HK's files in each consumer, as kopi has today, made by hand, by
  script or with git's subtree command.
- TypeScript's project references across a git dependency. This is the
  open route that ruled-out.md names.

## write-ups the author has in mind

- The author thinks the decision needs a proper write-up of what they
  want. Its least use is to let HK's docs say why HK works in a
  non-standard way, if it ends up that way.
- The author has two files in mind.
  - One states the author's approach to Node.js and TypeScript, with the
    reasons.
  - One outlines the approaches that may be possible for managing
    dependencies.
- The author has not asked for either file yet.

## what the session may and may not do

- This section overrides one rule of
  `/doc/ai/skill/approach-finding/skill.md`: that the session changes
  nothing until the author accepts an approach. The author has chosen to
  let this session experiment and change files.
- The session may run experiments. The author has installed the latest
  Node, and upgraded to npm 12, for this work.
- The session may change any file in this repo, up to porting all of HK
  into it.
  - The author commits everything before the session starts. So git shows
    the session's work as uncommitted, and the author can discard it.
- The session must not change anything in the kopi repo. It may read kopi,
  and copy HK from it.
- The session must not commit or push. The author considers that too
  dangerous.
- The session must not make a global change to Node or to the author's
  machine environment.
- The author suggests a consumer for experiments that link a consumer to HK: a
  minimal, experimental "Hardkopy doc" site, aimed at being published as
  an HK project deployed to GitHub, if that is possible. It is a
  suggestion.
