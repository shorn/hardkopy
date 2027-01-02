# Writing Hardkopy code

Binds `hardkopy/` — the five regions. A consumer-project's code under `src/` is
[site-anatomy.md](/website/doc/src/page/design/site-anatomy/site-anatomy.md).

Read this during a cleanup pass, not while solving the problem. Tactical code
is the right output of a solving session; the defect is never stepping back
afterwards. This is the step back, so it is written to be worked through: each
rule leads with the signal that fires it.

Each rule states its signal, its because, and its enforcement (or that it is
judgment). It does not state what it serves — that is the reader, every time,
and saying so ten times is the ceremony this guide argues against.

Every rule here is judgment with its reason attached: where the reason does
not hold, neither does the rule. Overriding one is allowed and costs one
sentence — name the rule and the reason it does not apply, in the change, so
the call is visible rather than silent.

What it deliberately does not cover, because another doc owns it and a second
copy would drift:

- the shape of what crosses Hardkopy's boundary — options, policies, presets —
  [interface-design-guide.md](./interface-design-guide.md), read while solving
  rather than during a cleanup pass, because an interface with callers is past
  what the brakes below allow fixing
- the two authors, the enforcement ladder, error messages as just-in-time help
  — [codebase-shared-model.md](./codebase-shared-model.md)
- mechanical constraints the build enforces —
  [rules.md](/website/doc/src/page/design/rules/rules.md)
- register, bullets, the cold-reader premise —
  [/doc/ai/skill/doc-writing-style/skill.md](/doc/ai/skill/doc-writing-style/skill.md),
  which also binds every comment written here

## Pass order

Run in this order; each pass changes what the next one has to do.

- structure — split functions, lift closures, hoist guards
- duplication — visible only once structure is settled, because splitting is
  what makes two similar shapes look similar
- comments — after the shape settles: a comment written before the split
  describes a block that no longer exists, and a block that became a function
  needs no comment at all
- types and errors — opportunistic, wherever the passes above expose one
- last look — one deliberate search for the big move the small ones exposed

## Structure

- a function body is steps at one altitude
  - signal: a block of code with a comment above it saying what the block does
  - action: extract the block; the comment becomes the function name
  - because: a name is checked by the compiler at every call site; a comment is
    checked by nothing
  - enforcement: none (judgment)

- a function does one thing
  - signal: you cannot name it without "and"
  - because: line count is not the rule and is gameable — a 90-line function
    that reads as eight steps is fine, a 20-line one doing two jobs is not
  - enforcement: none (judgment)

- edge cases are guard clauses, not branches wrapped around the main line
  - signal: the main path sits inside an `if`, or nesting passes one level
  - already the norm: `internal/page/prerender.tsx`, `internal/site/page-address.ts`,
    `internal/browser/browser-export.ts`
  - enforcement: none (judgment)

- a closure that closes over nothing from its parent is a module-level function
  - signal: a function defined inside another, referencing no binding from the
    outer scope
  - because: nesting asserts a dependency that does not exist, and forces the
    reader through the parent to reach the function
  - enforcement: none; mechanically detectable, no rule configured

- mutable state shared between two parts of a function means two functions and
  an explicit carrier
  - signal: a `let` at function scope, written in one callback and read in
    another
  - because: neither half declares the coupling, so neither half can be read
    alone — the worst failure available, because it is invisible
  - enforcement: none (judgment)

## Duplication

The hardest call in this guide, and the one a cleanup pass has the least
standing to make. Whether duplication is a real burden shows up over time —
the same bug fixed twice, one copy changed and the other missed — and a pass
reading a snapshot sees none of that. That missing evidence is why the first
rule is about cost: where the fix is cheap and reversible, act without the
evidence; where the fix is a new concept, its absence is disqualifying.

- the caution scales with what the fix introduces, not with how alike the
  copies look
  - a named function is cheap both ways: it is local, its blast radius is its
    call sites, inlining it back is mechanical, and it claims only what this
    block *does*. Extract on sight — it needs no evidence and no ceremony
  - a new concept — a shared interface, a configurable module, a protocol two
    callers implement — is expensive to introduce and hard to reverse: it
    claims these things *are* the same kind, it spreads through type
    signatures, later code gets written against it, and unwinding it means
    touching everything that named it
  - because: one caution applied to both tiers either blocks the cheap wins or
    waves through the expensive ones
  - enforcement: none (judgment)

- duplication is a defect when a reader must diff the copies to learn whether
  they differ
  - signal: two files or functions that answer the same question, where any
    difference between them is invisible without reading both
  - not a defect: two things that answer different questions and happen to look
    alike today
  - because: the cost is not the bytes, it is that neither copy can be trusted
    alone
  - enforcement: none (judgment)

- resemblance is not the test; changing together is
  - signal: would a change to one always be a change to the other? "Probably,
    but not certainly" means they are coincidentally similar and belong apart
  - because: an abstraction over coincidence couples things that want to change
    separately, and every later divergence is then paid as a parameter, a flag
    or a branch inside the shared thing
  - temporal evidence a static pass can still reach: `git log` over both
    paths. Copies that have never changed in the same commit are not one
    thing yet
  - enforcement: none (judgment)

- under uncertainty about a concept, leave the duplication and note it
  - because: the asymmetry runs one way — duplication is visible and local,
    both copies sit in front of you, and merging them later is mechanical; a
    wrong concept is invisible, and every month adds callers to unwind
  - to find out, build it and throw it away: a spike answers what reasoning
    cannot, and several signals in this section can only be seen by trying.
    What is forbidden is keeping it because it now exists — the spike's
    output is a judgment, discard is the default, and keeping it is a
    separate decision against the bar below
  - the note is what separates "left deliberately" from "missed": it deposits
    the over-time evidence into the code, so the next pass inherits the
    question instead of re-deriving it and reaching the same non-answer
  - a working note sits in BOTH copies, names the other by path, and states
    the condition that would reverse the decision. It keeps no change
    history — that is `git log` over the two paths, and a hand-kept tally is
    the changelog line the comment rules reject
  - enforcement: none (judgment)

- two instances cannot tell a rule from a coincidence, which is why the third
  is what licenses a concept
  - because: two points fit any line. The third instance shows which parts
    were the rule and which were incidental to the first two
  - does not apply to extracting a function — that is cheap enough that being
    wrong costs one inlinemmm
  - enforcement: none (judgment)

- fix by decomposing into pieces each caller composes its own way
  - extract what the copies genuinely share as small functions; let each side
    call them in its own order, with its own extras
  - signal you misjudged: the extracted function grows a long parameter list,
    or conditional logic switching on which caller is calling
  - because: those parameters and branches ARE the divergence, moved somewhere
    harder to see — proof the copies shared shape, not behaviour
  - action: decompose further before abandoning — smaller pieces composed
    differently by each caller is usually the shape that was actually there.
    If no piece survives that, the copies were not one thing
  - merging two callers into one configurable module is the expensive end of
    this, and occasionally right: sound when the variation is data on one
    stable axis, the god-abstraction
    [codebase-shared-model.md](./codebase-shared-model.md) warns off when the
    configuration is really "which caller am I"
  - enforcement: none (judgment)

## Comments

- the recoverability test decides whether a comment exists at all
  - recoverable from the code — do not write it
  - recoverable from this repo — cite the exact file, do not restate it
  - recoverable only from outside the repo — write it, at the point of use;
    this is the highest-value prose in the tree
  - because: the code is checked by tsc, eslint and the build; a comment is
    checked by nothing, so it earns its place only where nothing else can carry
    the fact
  - enforcement: none (judgment)

- a claim about someone else's code names the version it was true of
  - signal: a comment naming a dependency with no version beside it
  - because: quirks get fixed or mutate, and an unpinned present-tense claim
    defends a dead workaround forever — nobody can cheaply ask whether it
    still holds
  - `package.json` records what the build runs; the comment records what was
    observed. They agree the day it is written and diverge on every upgrade,
    and that divergence is the recheck signal
  - "verified empirically" always carries a version: it means nobody promised
    the behaviour
  - model: `internal/build/compile.ts` on the `rolldownOptions` key
  - enforcement: none; mechanically detectable, no rule configured

- a comment attaches to the thing it constrains
  - jsdoc on the declaration, then inline at the point of use, then the file
    header — value falls off with distance
  - a header earns orientation (two or three lines) plus constraints that
    genuinely span the file, e.g. `tooling/build.ts` on why the file holds no
    JSX
  - a header does not earn this project's own design rationale; cite
    [the design docs](/website/doc/src/page/design/) instead — a header arguing a
    decision is a copy that
    drifts from the one that gets maintained
  - models: `build-library/markdown.ts` citing rules.md,
    `internal/check/check-stylesheet.ts` citing goal.md and naming the ecosystem gap it closes
  - enforcement: none (judgment)

- ceremony is the smell, not density
  - signal: a comment restating a signature, a changelog line, commented-out
    code, prose enumerating what the code below does
  - because: density is set by how much irrecoverable fact a file carries, so
    there is no target ratio — `declaration/` runs past half comment by
    design, and framework code carries more than application code because its
    hardest facts live in someone else's repo
  - enforcement: none (judgment)

## Stop

A cleanup pass with no brake trades one unreadable shape for another.

- stop when a function reads as steps; splitting past that hides the algorithm
  in a call graph
- a single-use function whose name restates its one statement is worse than the
  statement
- never split just to reach a line count
- do not introduce a concept to remove duplication that costs nothing to read;
  extracting a function is cheap enough to need no such licence
- the diff should be smaller than the problem it fixes; if it is not, the
  finding was structural and belongs in [the design docs](/website/doc/src/page/design/), not in a
  cleanup

These brakes govern the passes above. One deliberate look for the big move
comes after them.

## Last look

Run once, after the passes above have stopped. The vantage point is better
than at the start: the code has just been handled, the small changes altered
what is visible, and the duplication pass left notes naming what it declined
to decide. A big improvement is often not so much missed at the start as
invisible then — four named functions show a seam a hundred-line body hid.

- start from what the earlier passes wrote down, then look past it
  - the duplication notes are the candidate list; re-read them against the
    code as it now stands, not as it was when they were written
  - then look for what none of them names: a module boundary in the wrong
    place, a concept the code keeps gesturing at, a phase that could go away
  - enforcement: none (judgment)

- the default output is a written finding, not a diff
  - because: a large change here has none of the evidence the small passes
    had, and [the design docs](/website/doc/src/page/design/) are where a structural finding is decided
  - a finding that cannot be stated in a sentence is not understood well
    enough to act on
  - enforcement: none (judgment)

- keep a big move only when the diff mostly deletes
  - signal to keep: concept count goes down, the change states as one design
    decision, the spike came out smaller than the code it replaces
  - signal to write it down instead: it is defensible rather than obviously
    better, or the argument for it needs the spike in front of you
  - being surprised by how well it worked is a reason to look harder, not a
    reason to keep — that surprise is also what motivated reasoning feels like
  - enforcement: none (judgment)

- the last look does not repeat
  - if a big move lands, re-run the small passes over what changed; do not run
    the last look again on the result
  - because: each big change makes another one visible, and nothing in the
    method converges
  - enforcement: none (judgment)

## Do not touch

Each of these reads as a defect against a generic style guide and is correct
here.

- comment density in `declaration/` — those files are the API reference; the
  [region map](../../readme.md) states there are no separate API docs and
  go-to-definition is how they are read
- inline comments recording ecosystem behaviour — the most valuable prose in
  the tree. Add a version pin rather than deleting; delete only once the
  dependency it describes is gone
- the deliberate scope limits: `internal/build/dev-server.ts` is not meant to be a
  polished dev experience, `internal/source/stage.ts` is not an asset pipeline. Both
  say so, and both are decisions
- anything [rules.md](/website/doc/src/page/design/rules/rules.md) mandates — a rule there
  outranks every judgment call here
