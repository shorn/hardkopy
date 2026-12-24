---
name: unpack-branch
description: Use when the user wants another branch's changes written into their working files, uncommitted, so they can review, test and commit themselves.
---

# Unpack a branch into the working files

Write everything the branch changed since it forked into the files on disk, as
if the user had typed it. The user reviews, tests and commits it themselves.

## How the user works

The user reviews files on disk in their IDE and commits from there. They never
look at the git index, so staging something doesn't show it to them.

## Rules

These apply the whole way through.

- Use the index along the way if you need to, but leave nothing you staged in it
  when you finish, stop early or fail.
- Never change history: no commits, and no moving `HEAD` or local branches. The
  user makes the commit.

## Names

- **From branch**: the branch being unpacked. It may have a local copy and a
  pushed copy.
- **To branch**: whatever is checked out on disk.
- **Local changes**: anything on disk that isn't committed. Hopefully nothing.
- **Fork point**: the commit where the from and to branches split.

## 1. Check the starting point

Fetch, then ask the user about any of these:

- There are local changes.
- The to branch has commits since the fork point.
- The from branch includes commits from another branch, such as a newer `main`,
  that the to branch doesn't have.
- The local copy of the from branch has commits that were never pushed.

## 2. Check the changes make sense together

Compare what the from branch and the to branch have each changed since the fork
point, plus any local changes. If anything clashes, ask how to resolve it, even
if git wouldn't call it a conflict.

## 3. Do the work

Write what the from branch changed since the fork point into the files on disk,
and leave it uncommitted.

## Report

- Report what changed and anything that needs the user's attention.
- Write a commit message only if asked, as text to paste, in the style of the
  repo's recent commits and with no AI attribution.
