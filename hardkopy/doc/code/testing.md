# Testing Hardkopy

Built, and run by `npm test`.

- this file: why the suite has the shape it has
- `hardkopy/test/`: what it proves, in the test names, and how — with each
  operational fact at the line that has to get it right

## Where it runs

- `npm test` builds and runs the suite in a container —
  `hardkopy/test/container.ts`, and the `Dockerfile` beside it
  - because: the suite binds fixed ports and rebuilds shared fixture dirs.
    Isolation is structural, not behavioural: the suite cannot see a host
    process, so a developer's dev or preview server is unreachable and two
    runs cannot interfere — an edit can reintroduce a probe, but cannot reach
    across a namespace
  - `out/` is the one path mounted back out, so traces land where the
    developer reads them; `test-results` is all the suite writes there, but
    the mount sits one level up because playwright clears its output by
    removing and recreating the dir, and a mount point cannot be removed
  - a missing precondition names itself and its fix in one line — no docker,
    or Docker Desktop stopped. The alternative is a setup failure that reads
    like a broken test run, which an agent "fixes" by killing servers or
    skipping tests
- `npm run test:host` is the same suite on the host, for headed debugging
  (`--ui`, `--headed`); keeping the fixed ports free there is the developer's
  own business
- the trade, recorded as a rough edge ([design.md](/website/doc/src/page/design/design.md)):
  the dev family observes a linux watcher, not the windows one the developer
  authors on

## It runs the source

- the suite runs Hardkopy's `.ts` files. A consumer-project runs the JavaScript
  that tsc compiled from them into `dist/`
  - because: `dist/` holds whatever was compiled last, so a suite that ran it
    could pass while the source is broken
- the nearest `package.json` decides which of the two an import reaches.
  `hardkopy/package.json` maps `#hardkopy/` names to the source, and the one at
  the top of the repo maps the same names to `dist/`

## One level, three families

- no intermediate tier, because there is nothing to substitute
  - Vite and rolldown run in-process; the only I/O is the filesystem
  - a middle tier would exercise partial pipelines against a requirement nobody
    has, which is just testing internals
- the three are not fidelity levels: each observes a claim from the only place
  that claim is visible
  - **contract** — what the build produces, and what it refuses. Visible from
    the build alone: no server, no browser
  - **artifact** — the output is a working website when preview serves it.
    Visible only from a browser
  - **dev** — dev renders what build renders, and recovers from failure.
    Visible only from a running dev server
- the claims themselves are stated elsewhere, not here
  - artifact's: [website-lifecycle.md](/website/doc/src/page/design/website-lifecycle/website-lifecycle.md)
  - contract's: [rules.md](/website/doc/src/page/design/rules/rules.md)
- no unit tests yet
  - which functions would earn one, and the export tension to settle first, is
    in [doc/todo.md](../todo.md)

## Nothing that matters is faked

- no mocking, at any layer — a test over a faked dependency proves the fake
  works
- Playwright ships one: `page.route()` intercepts and fakes network
  - not used here, and not to be. Observation is `page.on('request')`, which is
    what the artifact claims need anyway
- fixtures and hand-written values are not fakes: they are data the real code
  path consumes
- the thing Hardkopy cannot afford to fake is **a browser loading the artifact
  from preview's file server**
  - the artifact is the product; everything else is machinery for producing it
  - the argument predates the suite —
    [preview.ts](../../tooling/preview.ts) states it in its header

## Fixtures

- a test builds a fixture without the first step of `build()`, in which the site's own tsc
  checks it. It calls [build-site.ts](../../internal/build/build-site.ts), which has every
  other step
  - because: a fixture has no `tsconfig.json`, and some have a type error on purpose, to
    show what the rest of the build does with it
  - because: that step takes about a second, and the suite builds hundreds of times
  - [check-types.test.ts](../../test/check-types.test.ts) runs the whole of `build()`. It's
    the only one that would notice if `build()` did anything else wrong around that step
- a fixture stands in for a consumer-project: its own `src/`, compiled by calling
  `prepare()` then `build()` — the real verbs, never a test-only path
- named for the site, not for the family driving it, since two families can
  want the same one
- a committed fixture is an input no run writes into, `out/` excepted
  - a test whose phases write anywhere else in the tree — the dev family
    editing source — drives a `workingCopy` under `test/out/`, so no run
    can dirty the input the next one starts from
- left out of the typecheck, which is `hardkopy/test/tsconfig.json`
  - they are inputs to a test, not part of the program
  - and a `.md` import finds its sidecar through `rootDirs`, which would have to
    be set for each fixture's own `src` and `out/sidecar`
  - which is also why no test imports a fixture module: tsc pulls in what an
    included file imports, listed or not
- `#hardkopy/*` resolves inside one without configuration, because
  `hardkopy/package.json` maps it for every file below `hardkopy/`

## contract

- both directions live here: fixtures that must build clean, and fixtures that
  must be refused
  - a rendering claim — markdown, a transform, a staged asset reaching the
    page — is read off the emitted html, so it needs neither of the other two
- a refusal has a fixture with exactly one deliberate defect, or a `workingCopy`
  that the test puts one in
  - the fixture is named for its defect, and the source carrying it names the refusing
    file in its header
  - `broken-addresses` and `clash` have many defects each. One function answers for
    every address, and another for every two things in one place, and each reports all
    that it finds. A site for each defect would only show the same function again
- the message is half of every assertion
  - an error that fires with the wrong message costs the reader the same as no
    error at all ([codebase-shared-model.md](./codebase-shared-model.md) on
    guards as documentation)
- every defect is a runtime or build-time fault
  - which is both why the check exists and why the fixtures still typecheck
- one claim has no fixture, because nothing a consumer-project writes produces a
  script that Vite's manifest lacks
  - what that guard catches is Hardkopy and Vite disagreeing about how
    manifest rows are keyed

## dev

- dev failures are silent where build failures are loud
  - a broken build stops you; a broken dev server keeps serving while lying —
    stale content, a reload that never fires, an overlay that never clears
  - that is what makes the authoring convenience worth testing beside the
    product
- parity is the centre, and this test is the only thing enforcing it
  - `internal/build/dev-server.ts` claims it "runs the same prerender the static
    build runs"; `internal/build/host.ts` claims a page "renders identically in
    both". Two headers assert it and nothing else does
  - two differences are intended — scripts and stylesheets have the paths of their
    source files, and `transformIndexHtml` injects vite's client and the refresh
    preamble — and whatever survives normalising those must match
  - both sides are computed in the same run from the same source, so neither
    ratifies the other
- byte-comparing `out/site/` is a refactoring tool, not a test
  - a frozen copy of the output answers "did this change", never "is this
    right", so it ratifies whatever the output currently is, defects included

## What this cannot prove

- that the compiled package works, because the suite runs the source. A
  consumer-project that installs Hardkopy and builds shows that
- that a site's real host serves the site as preview does
  - what a host has to do is the list in
    [website-lifecycle.md](/website/doc/src/page/design/website-lifecycle/website-lifecycle.md) under
    "Turning the output into a website". Preview is Vite's server, and does all of
    it except for the not-found page, which the suite only tests in dev
  - whether a real host does the whole list is the site's own hosting,
    and is seen only on that host: every way the host differs from preview is
    a way the suite passes while production breaks
- that tsc finds the mistakes in a site's transform. `npm run typecheck` shows that,
  with [transform-types.tsx](../../test/transform-types.tsx)
- that tsc fails a typo'd content import
  - the suite asserts the sidecar mirror prepare writes, but no family runs
    the checker; that half of the failure contract is exercised by a
    consumer-project's own typecheck, when its pages import `.md` files
- that a build can replace `out/site/` on Windows while another program has a file in
  it open. [write-site.ts](../../internal/build/write-site.ts) says what it does about that
- that a real deploy succeeds
- anything about browsers the driver does not run
