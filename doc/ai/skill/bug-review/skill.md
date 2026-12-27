---
name: bug-review
description: Use when the author asks to go through a bug.md, the list of bugs that an earlier session noted and didn't fix. Finds the causes, and fixes nothing.
---

# bug review

Find out why the bugs in a `bug.md` happen, so that the author can decide what
to fix. Don't change any code.

[history.md](./history.md) says how this skill came about, and how far to trust
it.

## before you need the author

Do this for the whole file, so that the author doesn't have to wait for it bug
by bug.

- Read the code behind each bug, and group the bugs that have the same cause.
- Give the author one short list of causes, the most serious first. For each,
  say in two or three plain sentences:
  - how it happens
  - what should have caught it, and why that didn't
  - which bugs it explains
- Name the bugs that don't need fixing now.
- Say that the list only comes from reading the code, so some causes in it are
  probably wrong.

## with the author

The author picks a cause.

- Make one of its bugs happen, to test the cause. If you can't, say so, and say
  why you still think it's right.
- Answer the author's questions about it.
- When the author agrees with the cause, write it in the `bug.md`, and stop.
