---
name: backlog-triage
description: >-
  Lists everything outstanding on Hardkopy in one place, from every list of
  bugs, unfinished work and ideas: grouped, with the most important first, and
  with a recommendation of what to start on. Use when the author asks what's
  outstanding, or what to work on next. Fixes nothing.
---

# backlog triage

Put everything that's outstanding on Hardkopy into one prioritised list, so that
the author can choose what to work on next. The backlog is bugs, unfinished work,
decisions that nobody has made, and ideas.

Write one file, which "the full list" below describes, and change nothing else.
Leave the lists that you read as they are, even where they're wrong: the author
decides what happens to them.

## find everything

- Start from [/doc/todo.md](/doc/todo.md). It links to every list that somebody
  remembered to add, so read each one in full.
- Then look for what it misses: other `bug.md` files, notes, plans that aren't
  finished, and TODO comments in the code.
- Don't take items from the file that an earlier run of this skill wrote. It's a
  copy, and it may be out of date.

## check it

- Merge the items that are the same problem in different words. The lists were
  written by different sessions, so one bug is often in two of them.
- Read the code behind an old item before you list it. Bugs get fixed without
  anybody updating the list that they're in.
  - Leave out what's fixed, and tell the author which items a list still has open.
  - Reading is enough. Making every bug happen would take far too long, so say
    that you haven't.
- Leave out the limits that the author has accepted. They're on the
  [limitations page](/website/doc/src/page/intro/limitations.md).

## put it in order

- Group the items by what goes wrong for the person who's affected, such as "the
  site is published broken, and nothing says so". A group named after a part of
  the code doesn't tell the author how much it matters.
- Put the most important group first, and the most important item first in each.
  - A design change that the author has asked for matters more the more site code it
    changes, because it gets harder to make as sites grow.
  - A mistake that's published without an error matters more than one that stops the
    build. Catching mistakes at build time is what Hardkopy is for.
  - Say when one item has to wait for another.
- Keep small fixes in a group of their own, because they fit in at any time.

## the full list

- Write it to `backlog-triage/backlog.md`, in the author's directory under
  `doc/ai/temp/`. Replace the one from the last run.
- Start it with the date, and say which items were only checked by reading.
- Give each item a number and one line that makes sense by itself, and link the list
  that it came from. The author hasn't read the lists, so a line that only names a
  function or an old number tells them nothing.

## in chat

- Say what you'd start with, and why.
- Give the five most important items, and then how many items each group has. The
  whole list is too much to read in chat.
- Link the file.
