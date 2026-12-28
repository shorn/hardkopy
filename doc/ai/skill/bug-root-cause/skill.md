---
name: bug-root-cause
description: >-
  Finds the root causes behind Hardkopy's known bugs, and which bugs share one.
  Use when the author asks why bugs happen, whether any are related, or to go
  through a bug.md that an earlier session wrote. Fixes nothing.
---

# bug root cause

Find out why the known bugs happen, and which of them have the same cause, so that
the author can decide what to fix. Don't change any code.

[history.md](./history.md) says how this skill came about, and how far to trust
it.

## before you need the author

Do this for all the bugs, so that the author doesn't have to wait for it bug by
bug.

- Collect every known bug, as "find everything" and "check it" in
  [backlog-triage](../backlog-triage/skill.md) say. That merges the duplicates and
  leaves out what's fixed.
  - Skip the rest of that skill. The bugs don't need groups, priorities or a file
    here, because the author is asking why they happen, and not what to do next.
- If the author named a bug or a `bug.md`, start there. Find the causes of those
  bugs, and look at the other bugs only for ones with the same causes.
- Read the code behind each bug, and put the bugs that have the same cause together.
  Look across all the lists, because one cause can be behind bugs that different
  sessions found.
- Give the author one short list of causes. For each, say in two or three plain
  sentences:
  - how it happens
  - what should have caught it, and why that didn't
  - which bugs it explains
- Say that the list only comes from reading the code, so some causes in it are
  probably wrong.

## with the author

The author picks a cause.

- Make one of its bugs happen, to test the cause. If you can't, say so, and say
  why you still think it's right.
- Answer the author's questions about it.
- When the author agrees with the cause, write it in the list that has the bug, and
  stop. If its bugs are in several lists, write it in one of them, and link to it from
  the others.
