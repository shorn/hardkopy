---
name: backlog-triage
description: >-
  Lists what's outstanding on Hardkopy, from every list of bugs, unfinished work
  and ideas, with the most important first. Use when the author asks what's
  outstanding, or what to work on next. Fixes nothing.
---

# backlog triage

Help the author choose what to work on next. Don't fix anything, and don't change the
lists that you read.

## find everything

- Start from [/doc/todo.md](/doc/todo.md), and read every list that it links to. Then
  look for lists that it misses.

## check it

- Merge duplicates. Different sessions wrote the lists, so one bug is often in two.
- Read the code behind each item, because bugs get fixed without the lists being
  updated. Leave out what's fixed, and what the
  [limitations page](/website/doc/src/page/intro/limitations.md) accepts.

## tell the author

- Write the list to `backlog-triage/backlog.md`, in the author's directory under
  `doc/ai/temp/`.
- In chat, keep it short: what you'd start with and why, and a link to the file.
