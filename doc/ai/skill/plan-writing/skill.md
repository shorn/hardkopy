---
name: plan-writing
description: >-
  How to write a document that a later LLM session will act on, such as a
  plan, a handover or a prompt, and how to act on one. The document states
  where the work ends, the decisions already made and how done is checked,
  and leaves the steps to the session that does the work. Apply when writing
  such a document or when given one to act on.
---

# plan writing

A plan here means any document that one session writes for a later session
to act on: a plan, a handover, a prompt. Plans are ephemeral writing, and
`/doc/ai/skill/doc-writing-style/skill.md` says which of its rules they
take.

## the failure

- The session that writes a plan usually cannot do the work. It was asked
  for a plan and not for the change, so it has not run the build, made the
  change or seen it fail.
  - Every implementation detail it writes down is therefore a guess,
    however exact it looks.
- The session that acts on the plan can do all of that, and has the
  author's permission to. But it reads the details in the plan as
  instructions, and follows them in place of solving the problem.
- So the guesses of the session that knew least become the rules of the
  session that knows most.

## the rule

- A plan states where the work ends. The session that does the work finds
  the way there.
- A plan holds at most these things.
  - The goal: what is true when the work is done. An approach agreed with
    the author is part of the goal, and
    `/doc/ai/skill/approach-finding/skill.md` says what an approach is.
  - The decisions already made, each with its reason. The acting session
    does not reopen them.
  - How done is checked. The checks are independent of the session that
    does the work, in the sense that
    `/doc/ai/skill/approach-finding/skill.md` gives: a test that the acting
    session writes does not show that its own work is right.
  - What is out of scope.
  - Traps: failures that are silent or expensive, each with the evidence
    for it. A failure that the first build or test run shows is not a trap.
- A plan does not hold these things.
  - Steps, or the order of them.
  - Commands, code or config.
  - A list of the files, commits or identifiers to change. The acting
    session changes exactly the listed ones, whether or not the goal needs
    that.
  - A fact about the repo or a tool that the writer did not check. A
    checked fact goes in only when the goal depends on it, and a statement
    the writer could not check says that it was not checked.
  - Anything the repo already says. The plan links to it.

## acting on a plan

- The goal and the decisions bind. Everything else in the plan is a hint.
- Check each fact about the repo against the repo before relying on it. The
  writer may not have.
- A better way that meets the goal and the decisions is correct, even where
  the plan describes another way. Say so in chat before building it, so the
  author knows the work will differ from the plan they read.

## the test

- Could a competent engineer, given only the goal, the decisions and the
  checks, do the work a different and better way and still satisfy the
  plan? If not, the plan is a script.
