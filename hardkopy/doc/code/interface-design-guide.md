# Designing Hardkopy's interface

Binds what crosses the boundary: the four regions a consumer-project imports —
`declaration/`, `build-library/`, `tooling/`, `browser/`. `internal/` is out of
scope; nothing outside Hardkopy names it ([../../readme.md](../../readme.md)).

Read this while solving, not after. That is the one place it differs from
[code-writing-guide.md](./code-writing-guide.md), which is explicit that it runs
during a cleanup pass. Interface shape is not recoverable by one: once callers
exist, that guide's own brake — "the diff should be smaller than the problem it
fixes" — forbids the fix. A boolean that should have been a value is permanent
by the time the cleanup pass sees it.

Scope is what the package exports: `exports` in `/package.json` names those four
regions and nothing else ([rules.md](/website/doc/src/page/design/rules/rules.md)). This guide
shapes what crosses the boundary — it does not license generality for a consumer
that does not exist
([codebase-shared-model.md](./codebase-shared-model.md) on over-generalization).

What another doc owns, because a second copy would drift:

- where a claim becomes observable, and what that costs — decided upstream of
  this, in [testability-guide.md](./testability-guide.md)
- mechanical constraints the build enforces —
  [rules.md](/website/doc/src/page/design/rules/rules.md)
- function shape, duplication, comments —
  [code-writing-guide.md](./code-writing-guide.md)
- register, bullets, the cold-reader premise —
  [/doc/ai/skill/doc-writing-style/skill.md](/doc/ai/skill/doc-writing-style/skill.md)

## The caller is a TypeScript programmer

The premise every rule below rests on.
[goal.md](/website/doc/src/page/design/goal/goal.md) states the audience — Hardkopy "assumes
you already live in the JavaScript/TypeScript ecosystem", is "aimed at app-devs,
not content authors", and is "glue between proven tools, not a new law".

- where TypeScript already has a mechanism, that is the mechanism
  - object spread is how a caller overrides a preset
  - a union type is how a set of choices is enumerated
  - `satisfies` is how a value is checked against its type
  - go-to-definition is the API doc — there are no separate API docs
    ([../../readme.md](../../readme.md))
- because: invented machinery must be learned, documented and maintained, and
  displaces an idiom the caller already knows and the compiler already checks
- so machinery Hardkopy invents is justified against the idiom it displaces,
  and the burden is on the machinery
- enforcement: none (judgment)

## Rules

- a choice the caller makes is a value, not a flag
  - signal: you are about to add a boolean option, or write a bare constant
    (`?? 1_000`) into a function body
  - because: a boolean answers "on or off"; the reader's question is "what does
    on *mean*", and a constant in a body answers it only to whoever reads the
    body
  - the reader's test: can they answer "why did it do that?" from the value
    alone, without opening the code that consumes it
  - model: `CompressionPolicy` (`tooling/preview.ts`), which says what gets
    compressed, and how
  - a value is also what a test can aim: it names the exact condition to
    exercise, where a flag can only be on or off
    ([testability-guide.md](./testability-guide.md) on fixtures reaching the
    condition under test)
  - enforcement: none (judgment)

- named presets are the defaults, and spread is the override
  - signal: an options interface whose default is an inline literal, or a
    partial-override parameter you are about to design
  - because: the default becomes readable at its own definition instead of
    scattered across `??` in a body, and the caller's override needs no
    mechanism — `{ ...preset, field: value }` is already typechecked
  - a preset that mimics an external system carries its pin, per
    [code-writing-guide.md](./code-writing-guide.md) on claims about someone
    else's code: the preset is the claim, so the date and source sit on it
  - enforcement: none (judgment)

- policy is data in the region the caller imports; mechanism is code in
  `internal/`
  - signal: the rules governing a behaviour are conditionals inside the code
    that performs it
  - because: the two change for different reasons and are read by different
    people — a caller retunes the policy without reading the mechanism, and the
    mechanism is then a function of its parameter rather than of its own
    branches
  - the split also makes the policy quotable: a value can be printed, diffed
    and pasted into a doc; a branch cannot
  - enforcement: none (judgment)

- a boolean survives only where the axis cannot grow
  - signal that it cannot: you can name a third state, or a knob that lives
    *inside* the `true` case
  - because: every later knob on a boolean axis arrives as a second parameter
    that is meaningless unless the first is set, and nothing in the type says so
  - not every option is a policy: a port is a number, a path is a path
  - enforcement: none (judgment)

## Stop

Applied without brakes, this guide produces the god-abstraction
[codebase-shared-model.md](./codebase-shared-model.md) warns off.

- one axis with no imaginable second stays a parameter
- a preset exists because a real host, tool or workflow needs it — not to round
  out a set
- do not wrap a TypeScript mechanism in a Hardkopy helper; that is the root
  principle inverted
  - this governs sugar over what TypeScript already expresses. A helper doing
    something no idiom does is not a wrapper — `bundle(import.meta, islands)`
    records a module's own identity, and nothing in the language does that
  - for sugar, the line is the delete test: remove the helper and callers get
    wordier, never broken
  - because: a convenience becomes the API by accretion, with nobody deciding
    — and once it is the only door, the idioms it was sugar over are gone,
    along with the caller's ability to reach past it
- a policy needing a function field is mechanism leaking into data — the split
  was drawn in the wrong place, so redraw it rather than widen the type
- when the shape is genuinely unclear, ship the narrow thing: widening an
  interface later is additive, and narrowing one is not
