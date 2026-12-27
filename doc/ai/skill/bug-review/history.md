# history of the bug-review skill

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
