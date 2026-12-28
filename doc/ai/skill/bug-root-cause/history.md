# history of the bug-root-cause skill

## 2026-12-28: renamed, and it covers every known bug

Nobody has used this version either.

- The skill was called `bug-review`, which sounds like a review of all the known
  bugs. Nothing did that yet, so `backlog-triage` was written for it, and this skill
  got a name that says what it does.
- It used to read one `bug.md`. The author wanted it to look at all the bugs, to see
  if any are related. One bug, two bundles in one file, was in two lists at the time.
- The author said that it doesn't need to care about categories or priorities. So it
  only takes the finding and checking from `backlog-triage`, and it no longer sorts
  the causes by how serious they are, or names the bugs that can wait.

## 2026-12-27: first version, a sketch

Nobody has used this version, and nothing in it has been tested.

Where it came from:

- An LLM session was asked to write docs. It found 24 bugs on the way, and the
  author let it fix them. It fixed them one by one, and never asked why they
  happened. The author rejected the work.
- One question from the author, "how did 1 happen?", led to the cause: the build
  doesn't run tsc. That explained other bugs in the list too, and some of the
  fixes weren't needed.
- The session then looked for causes in the whole list. It came up with nine
  that several bugs share. It tested one of them.

What the author changed in the draft:

- The draft took one bug at a time, with the author there for each. That takes
  too much of the author's time, so the session now reads the whole file first.
- The draft made every bug happen first. Now that's only for a cause that the
  author picks.
