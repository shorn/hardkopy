# Codebase shape — built for an LLM and a human

Most of the code is written by the LLM; the human supplies what the LLM can't.
This doc captures the principles that follow from that, and the shared model
they produce, so every future change (and every future session) has the same
lens.

## The two authors

- The LLM writes most of the code. It needs legibility and drivability: code it
  can take in cheaply, and seams it can drive deterministically. And it **starts
  every session blank** — nothing told to it persists, so whatever the project
  needs it to know must live in the repo, and whatever it must never do again
  must be enforced in code; docs can't enforce.
- The human supplies the things an LLM genuinely cannot: taste, gameplay feel,
  animation feel, aesthetic judgement. The recording-a-vignette-and-watching-it
  loop is the human's primary I/O channel into the project.

The codebase is their shared workspace. Structure every part of it to serve
both.

## Principles

### Readability is LLM-efficiency, not a human-vs-machine trade-off

An LLM can read tangled, poorly-structured code, but doing so chews tokens,
slows iteration, and specifically makes the attention mechanism work poorly. The
same things that help a human — small files, functions factored out for
structural decomposition, clear names, narrow seams — make the LLM faster and
more reliable. Simple beats clever.

### Low coupling, but not over-generalization

Prefer a few thin, separate, readable tools sharing small helpers over one grand
abstraction. The seductive failure mode here is a unified "framework"; resist
it. A god-abstraction couples everything to one shape and is harder for both
authors to reason about than three honest tools.

### Docs remember; only code enforces

Convert recurring failure modes into enforcement.

None of this is LLM-specific: types, tests and lint predate LLMs because human
authors forget, get lazy, get distracted, change their minds and vary in
experience — everything here is good engineering with no LLM in sight. The LLM
is the limit case (blank at the start of every session), which turns an old
discipline into a survival rule.

What persists across sessions and authors is the repo, and its layers are not
equal: docs (this file included) are memory — they work only if found, read and
heeded, which no author (humand or bot) reliably does. Enforcement lives in
code: a test, a lint rule, an exhaustive type, a construction that makes the bad
state unrepresentable. Even code can be subverted — an author under pressure
deletes the failing test, `eslint-disable`s the rule, widens the type to make
the task at hand easier — but each rung up the ladder turns a silent omission
into a **loud act in the diff**, which review catches at a glance.

A guard earns its keep the same way for both authors: simple, specific, local to
the mistake, cheap to maintain, self-explaining. An error message that says why
and what to do instead (with a breadcrumb to the fuller rationale) is
documentation delivered at the moment of the mistake, the one form neither a
distracted human nor a blank LLM can fail to read.

A first bug is an instance — fix it, pin it with a test. A recurring bug is a
failure mode of the author, and proof the current rung didn't hold: move the
class or code up the ladder, once, so safety compounds instead of resetting.

Two tests any such fix must pass:

- Does correctness still depend on an author reading or remembering anything?
- Would subverting the guard shout in the diff?

### Just-in-time help

Enforcement stops the bad thing; it doesn't tell anyone the good thing exists.
For that, print a breadcrumb to the doc at the moment it is most likely to
matter — the same move as an error message that says what to do instead,
applied to the whole toolchain rather than just to failures. A recurring
mistake goes up the enforcement ladder; a thing the reader simply doesn't know
exists gets a breadcrumb.

The moments are wherever a command ends and the reader is deciding what to do
next:

- the default `test` target runs — say that integration tests exist, and where
  they're documented
- a build or integration run finishes clean — point at the checklists and the
  quality/code-review passes that come next
- a build step or a test fails — point at the troubleshooting doc for that
  failure

None of this is built yet. When it is, the hard part won't be finding places to
print things; it will be printing few enough.

Volume is the whole game. Docs go unread because there is too much of them and
no one knows which part they need; dumping that same bulk into build output
moves the problem somewhere it can't be skipped, and the reader adapts by
skipping the output too. Once the tooling is noisy, every breadcrumb in it is
worthless, including the ones that were right. So treat the budget as fixed and
small:

- one line per moment, pointing at a doc — not a summary of the doc
- fire on the condition, not on every run; a line that prints every time is
  read zero times
- earn the space by being non-obvious — a breadcrumb for what the reader would
  have done anyway is pure cost
- when one stops being read, delete it; dead breadcrumbs devalue the live ones
