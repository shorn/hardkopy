# Build tooling vision

Aspirations for the build tooling of this project. None of it is built; this
describes the target, not the code as built.

## Build output is a shared resource

- both authors overspend it — the default habit is to mirror every sub-tool's
  chatter to the console
- the cost lands differently on each
  - the human learns build output is noise and stops reading it — rational, and
    permanent; after that nothing printed there is seen again
  - the LLM can't stop reading it: output lands in context whole, pollutes the
    session, and drives it to grep and tail its own build log for what the build
    could have told it directly
- the habit is inherited — cargo, npm, bundlers, compilers and test runners all
  narrate at length, so tooling written on top narrates too
  - their verbosity is their choice about their output; whether it reaches our
    console is ours

## Emit once, filter at the sinks

- steps emit everything they have, always, to a logger; no step decides what is
  worth printing
- the file sink keeps all of it, every run
- the console sink is filtered: one line per step, plus failures
- `--verbose` (or an env var) changes the console filter and nothing else
  - no second code path to drift out of sync with the first
  - no re-running the build to get detail — the verbose record already exists
    from the first run, and builds are not designed to be re-runnable
- so the decision to show detail is made after the outcome is known, which is
  the only moment anyone knows which output mattered

```
✓ typecheck   1.2s
✓ unit        3.4s
✗ bundle      8.9s   log/2026-07-26T14-02/bundle.log
    <last 40 lines of bundle.log>
```

## Bound what a failure prints

- print a bounded tail of the failing step's log, plus the path to the whole of
  it — an unbounded dump re-creates the problem at the worst possible time
- bound the fan-out as well as the tail: one root cause fails many steps
  - Bazel made failure-dumping the default and reverted it; an error in a base
    class fails every test depending on it, and the terminal is unusable again
  - on a mass failure, print one step's tail and the paths for the rest
- print the exact command that re-runs the failing step, as ninja does
  - re-running one step is plausible; re-running the build for detail is not
- allow tuning of the volume printed by the "bounded tail", both globally and on
  a per step/tool basis
  - tolerance for noise varies by user/context, and any harcoded limit will like
    miss the root cause in the log (you'll never get to 100%, but
    customisability of the volume will let you catch some important ones that
    recur)

## Progress without narration

- streaming output is a proxy progress indicator for two questions
  - "is it alive?" — an elapsed tick on the running step's line, plus a
    heartbeat for long steps; CI runners also kill jobs that go silent
  - "is it doing the right thing?" — name the steps, in order, as they start;
    the compiler's chatter never answered this
- animate only when the console is a TTY
  - piped to a file, a CI log or an LLM's context, spinners and carriage returns
    become garbage bytes

## If it matters on success, assert it

- printing on the happy path is usually the wish that someone will notice
  something
- nobody reads a successful build's output — the human doesn't, the LLM reads
  only the tail
- so assert the property instead: check it, fail the step, let the failure path
  do the talking
- if you wouldn't fail the build over it, it hasn't earned a line

## Warnings are errors

- the same move, applied to the noisiest instance
- most build noise is accumulated warnings nobody fixed, not tool chatter
  - routing them elsewhere hides the debt; failing on them removes it
  - once the steady state is silent, anything printed is new by definition
- the cost is a toolchain upgrade that adds a warning breaking the build
  - the same trade as a failing test, and paid once per warning rather than on
    every read of every build

## Keep the logs

- retain the last N runs at stable paths, successes included
- success is not correctness — the run you end up needing is usually the one
  that looked fine at the time
- in CI: upload the log directory as an artifact, and print the failure tail
  into the job log so the common case needs no download

## Write for the reader who arrives at the end

- the LLM reads the tail of what it ran; the human scrolls up from the bottom
- put the verdict last: status, timings, log paths
- use stable prefixes so anyone who must filter can do it deterministically

## What the quiet buys

Volume discipline is the precondition for just-in-time help — see the principle
of that name in [codebase-shared-model.md](./codebase-shared-model.md).

- a breadcrumb to the integration-test doc is invisible in a thousand lines of
  compiler output, hard to miss in twelve lines of step summary
- every line spent narrating is taken from the lines that could have told
  someone something they didn't know

## What this doesn't solve

- a hung step still tells you nothing — the heartbeat says it's alive, not what
  it's waiting on; timeouts that print the log path are the fallback
- parallel steps interleave — per-step files fix the record, but the console
  needs buffered per-step blocks printed on completion, or a fixed status area
- "succeeded, but wrong" is only half-addressed by keeping logs, because nobody
  reads them — anything you rely on noticing belongs in an assertion
