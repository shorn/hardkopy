# Working on Hardkopy

How the code is written, rather than what it does. The design docs say what it
does, and they start at [design.md](/website/doc/src/page/design/design.md).

This file is the entry point: the order the work is done in, and which document
binds at each step. Point a session here.

Two bind throughout, not at one step:

- [codebase-shared-model.md](./codebase-shared-model.md) — the two authors the
  codebase is built for, the enforcement ladder, and why docs remember while
  only code enforces
- [/doc/ai/skill/doc-writing-style/skill.md](/doc/ai/skill/doc-writing-style/skill.md)
  — binds every doc and every code comment written along the way

## Setting up

- Hardkopy is set up as two npm projects. The one at the top of the repo has what
  Hardkopy needs to run and to compile, and the one in `hardkopy/` has the tools
  that test and lint it. [rules.md](/website/doc/src/page/design/rules/rules.md) says why they are
  separate.
- After cloning, run `npm install` at the top of the repo, and then in
  `hardkopy/`. Later, run it again only in the folder whose `package.json` or
  `package-lock.json` changed.
- Run every script from the top, for example `npm test` or `npm run check`.

## Order of work

The order of first consideration, not a waterfall: real work loops back, and a
later step routinely sends you to an earlier one. What the order buys is that
nothing is *first* considered too late to act on.

1. Know what you are changing. [goal.md](/website/doc/src/page/design/goal/goal.md) for what
   Hardkopy is for, [rules.md](/website/doc/src/page/design/rules/rules.md) for the
   constraints that outrank every judgment call below,
   [lifecycle.md](/website/doc/src/page/design/lifecycle/lifecycle.md) for which phase you are in.
   - skip it and you build something Hardkopy is not for, or break a rule the
     build enforces and learn it at the end
2. Decide how it will be observed —
   [testability-guide.md](./testability-guide.md).
   - skip it and the feature ships with no place to test it, or with a test
     that passes without exercising it
3. Shape what crosses the boundary, where a consumer-project can see it —
   [interface-design-guide.md](./interface-design-guide.md).
   - skip it and the shape is permanent before anyone has read it: step 5
     cannot fix an interface that already has callers
4. Solve it. No guide binds here by design: tactical code is the right output
   of a solving session, and the defect is never stepping back afterwards
   ([code-writing-guide.md](./code-writing-guide.md)).
   - skip the stepping back and the tactical shape becomes the house style,
     because the next session reads it and matches it
5. Clean up — [code-writing-guide.md](./code-writing-guide.md), in its own pass
   order.
6. Record what was decided, attached to the thing it constrains: a constraint
   becomes a rule with its because in [rules.md](/website/doc/src/page/design/rules/rules.md),
   an accepted limit becomes a rough edge in
   [design.md](/website/doc/src/page/design/design.md), something deferred goes to
   [../todo.md](../todo.md) with the condition that would reverse it.
   - because: a record attached to the thing is edited by whoever changes the
     thing, where one filed on its own ages on its own — which is why the design
     docs describe the code as built rather than logging what was decided about it
   - [decisions.md](/website/doc/src/page/design/decisions/decisions.md) is the one register, and it holds
     one kind: an alternative rejected, which leaves no code to attach to. Read
     before changing a name or a mechanism; not an append-target for anything
     else
   - skip it and the next session re-derives the question, or re-opens it and
     lands somewhere else

Not every change earns six steps. A change that adds a claim — new behaviour, a
new option, a new failure — runs the sequence. A mechanical edit runs step 5 and
stops.

## The documents

- [codebase-shared-model.md](./codebase-shared-model.md) — the lens; always
- [testability-guide.md](./testability-guide.md) — design time: where a claim
  becomes visible, and what it costs
- [interface-design-guide.md](./interface-design-guide.md) — the shape of
  options, policies and presets a consumer-project sees
- [code-writing-guide.md](./code-writing-guide.md) — the cleanup pass over
  `hardkopy/`: function shape, duplication, comments
- [testing.md](./testing.md) — the suite as built: its three families, and what
  none of them can prove
- [build-tooling-vision.md](./build-tooling-vision.md) — the target for build
  output and logging
