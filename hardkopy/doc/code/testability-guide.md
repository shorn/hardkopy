# Designing for test

Binds `hardkopy/` and `test/`. Read before the shape is settled — while
architecting a feature, planning a change, or deciding what an option looks
like. It is the earliest of the authoring moments
([readme.md](./readme.md)).

[testing.md](./testing.md) is the other half, and answers a different question:
it describes the suite that exists — its three families, its fixtures, what
none of them can prove. This file is about the thing being built, and the
property it must have before any of that is writable.

What another doc owns, because a second copy would drift:

- the suite's families, fixtures and limits — [testing.md](./testing.md)
- the shape of what crosses the boundary —
  [interface-design-guide.md](./interface-design-guide.md)
- the enforcement ladder, and guards as documentation —
  [codebase-shared-model.md](./codebase-shared-model.md)

## A claim you cannot observe is a claim you cannot ship

[testing.md](./testing.md) names three families, and each exists for one
reason: a claim is *visible only from* one place — the build, a browser, or a
running dev server. So the first question a design answers is where its claim
becomes visible. That answer is architecture, not a test chore, and it is paid
on every run for the life of the feature.

- decide the observation point before the shape
  - signal: you have a design and no answer to "where would this be visible,
    and what would prove it"
  - because: the observation point sets the cost — a claim visible only from a
    browser puts a browser in the loop forever, and that is a decision worth
    making deliberately rather than discovering
  - when the answer is none of the three families, the feature has added a
    claim the suite has no home for. That is a design finding: either the
    claim belongs to an existing family and the design is obscuring it, or the
    feature is reaching past what Hardkopy is for
    ([goal.md](/website/doc/src/page/design/goal/goal.md))
  - enforcement: none (judgment)

## Rules

- a fixture must be able to reach the condition under test
  - signal: the thing under test has a threshold, a size, a count or a timeout,
    and you have not checked that a fixture crosses it
  - because: a fixture that never reaches the condition yields a test that
    passes without exercising anything — strictly worse than no test, because
    it also reports coverage
  - the fix is usually to pin the condition in the test rather than inherit it
    from a default, so the threshold is stated where it is relied on
  - enforcement: none (judgment)

- a test-only configuration is paid for by the claim it weakens
  - signal: you are about to run the suite with settings a consumer-project
    never runs
  - the test: is the configuration visible to *the claim under test* — not
    merely visible to the browser. A port is not: nothing about the artifact
    depends on 4173. Transport encoding is not either: it changes the bytes on
    the wire, and no artifact claim reads them. A substituted dependency is,
    and that is the one [testing.md](./testing.md) refuses
  - because: [testing.md](./testing.md) rejects proving a substitute works;
    an invisible divergence is free, and a visible one spends the family's
    central claim
  - so diverge freely on the invisible, and when diverging on the visible,
    name what it buys — usually diagnosability, which is a real purchase
  - enforcement: none (judgment)

- a default carrying a threshold is pinned by the suite, not inherited
  - signal: the production default holds a size, count or timing threshold, and
    the suite takes the default
  - because: the suite's behaviour becomes a function of fixture content — a
    page grown past the threshold for an unrelated reason silently changes what
    happens, in tests that were never about it
  - the trap arms itself later and fires on the author least able to read it:
    they were testing something else, and nothing in their test names the
    threshold
  - so the suite states which side it runs on, and the test that *is* about the
    threshold pins both sides explicitly
  - enforcement: none (judgment)

- test infrastructure hides setup, never the claim
  - signal: learning what a test asserts means opening a helper
  - because: a test is read far more often than it is written, and almost
    always while something is already broken
  - model: `test/artifact.test.ts` — `buildFixture('island')` and
    `startPreview` hide a build and a spawned process; every assertion stays
    literal in the test body
  - the counterweight: abstracting the assertions themselves into shared
    infrastructure buys reuse and costs readability at the moment readability
    matters most
  - enforcement: none (judgment)

- a test couples to the claim, not to the mechanism that satisfies it
  - signal: renaming an internal breaks a test that was never about it
  - because: the tax is invisible until a refactor, at which point it is paid
    all at once and looks like the refactor's fault
  - `test/` may import `internal/` ([../../readme.md](../../readme.md)) — that
    is an import permission, not a licence to assert on internals
  - enforcement: none (judgment)

- `test/` is written to the same standard as `hardkopy/`
  - signal: a test file that would fail [code-writing-guide.md](./code-writing-guide.md)
    if it sat one directory up
  - because: the exemption `test/` holds is about imports — nothing imports it,
    and it may reach into `internal/` — and says nothing about how it is
    written; test infrastructure is code that fails at the worst moment
  - enforcement: none (judgment); the writing guides bind `test/` unchanged

## Stop

- do not warp a design to make it testable past the point where the design gets
  worse; record the untestable part in [testing.md](./testing.md) under what the
  suite cannot prove, which is what that section is for
- do not add a family — [testing.md](./testing.md) argues one level and three,
  and a fourth needs that argument reopened, not sidestepped
- do not build test infrastructure before its second caller; the first test
  writes its own setup inline
- a claim already enforced in code does not also need a test proving the
  enforcement exists — check the ladder first
  ([codebase-shared-model.md](./codebase-shared-model.md))
