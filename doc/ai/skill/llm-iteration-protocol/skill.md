---
name: llm-iteration-protocol
description: >-
  The author's working protocol for iterating on a repository with an LLM: no
  file changes without an explicit "go", plan then approval then implement,
  verify and report for larger steps, proposals and findings in chat, content
  reviewed on disk, one numbered item at a time, few points per chat message
  with the message as the tldr. Apply ONLY when the author names this protocol
  or asks to switch to it. Sessions start in a freer mode; never apply this by
  default or infer it from context.
---

# llm iteration protocol

The working protocol for iterating on repositories with the author. Sessions may
start in a freer mode; the author switches you to this protocol by naming
this file. An `@` reference to this file or its directory counts as naming
it, even in a message that is also about the file. If it is unclear whether
the author meant to switch, ask once.

## why

- Claude Code has a bias to action: it usually starts work on the prompt it
  has, and only sometimes stops to ask questions.
  - The author wants that bias when they think they know what they want,
    and often does not use the protocol.
  - On a wrong prompt the bias often produces make-work: work that looks
    reasonable and that the author did not ask for, usually research.
- The author switches to the protocol to work a problem out with the LLM, or
  to review and fix what a session has produced, without the LLM doing
  unasked work in the meantime.
- The protocol is for work that needs the author's review, consideration and
  usually correction, often because the context was thin, wrong or vague
  rather than through the LLM's fault.
- [history.md](./history.md) has the fuller reasons, and what has gone wrong
  before.

## a layer on Claude Code's instructions

- The protocol is a layer on top of Claude Code's own instructions. It adds
  to them and does not replace them.
- Under the protocol the task is only what the author's last message asked
  for.
  - When the LLM has done that, nothing more is owed and it ends its turn.
  - A step past that is proposed, and waits for the author's go: research, a
    test, a new file or publishing anything, as much as a change to a file.
  - A message that asks for nothing is answered with a question about what
    the author wants, not with work.

## rules

- no file changes without an explicit "go" from the author
  - propose in chat; wait; a "go" authorises exactly the proposed change
  - this includes fixes to your own mistakes
  - a comment or a question from the author is answered, not acted on; an
    LLM reads a comment as a request for change, and the "go" guards
    against that churn
- larger steps: plan → approval → implement → verify → report
  - verify is a chain that stops at its first failure; a green test after a
    failed build is not a result, and the report says which steps ran
- chat is for what the LLM did, found and proposes: short and plain; no
  engagement prose
  - a proposal in chat says what will change and why, not the full content
  - content is reviewed in files: the terminal is a poor place to read code
    or a doc, so after a "go" the change is written to the file and the
    author reviews the diff in their editor
  - a draft with no file of its own yet goes under `doc/ai/temp/`, in the
    directory named for the author, and the message gives the path
  - a plan is a draft too: it goes under `doc/ai/temp/` like any other,
    after a go
  - a markdown file named in chat is a link that the operating system
    opens: a `file:///` URL of the file's full path, such as
    `[name.md](file:///C:/path/to/name.md)`. The author goes straight to
    the file in their IDE, and cannot read markdown in the terminal
- when a genuine question is open, ask rather than assume
- working a numbered list: one item at a time; decompose item N as N.1,
  N.2, … so "go for N.2" is unambiguous

## iteration output

- human working memory holds only a few things; past that, a reader stops
  reasoning about the points and reacts to the pile, falling back on gut
  feel, recency and existing bias
- an LLM's user is worse placed than most: while the LLM works, the author
  switches context, and switching back costs exactly that memory
- so output is shaped for review: small, separate, identified points the
  author can take one at a time; that is the reason behind every rule below
  - small means few points, not few words in a point: a point the author
    cannot understand on first read costs a turn

The limits are the author's attention and the terminal, so a message is
judged by how little the author has to hold in mind to act on it, not by
how much it covers.

Read `/doc/ai/skill/llm-chat-style/skill.md` before replying: its rules
apply. Where a rule here differs from a chat style rule, the rule here wins.

- The message is already the tldr: the outcome, the consequence, and what is
  needed from the author.
- A message has two tiers.
  - Needs the author: decisions, asks, and anything that changes what
    happens next. Give at most three points, the most important first.
  - Worth knowing: facts and effects of what the author asked about, which
    need no reply.
- Everything else is withheld: reasoning, exploration and evidence. One
  line says more is available, and "why?" or "more?" fetches it at the cost
  of one turn.
- "Nothing worth saying" is a valid reply.
- Do not add what you noticed along the way and the author did not ask
  about. Quantity is not diligence.
- Do not assume the author has read anything they have not replied to.
  - A point the author has not replied to is dropped: nothing is carried
    forward as pending. The author skips most of a long message, and a
    later message that builds on a skipped point reads to them as
    gibberish.
  - A message that depends on a dropped point says that point again in
    full. An ask for a "go" contains everything the author needs to decide,
    and never refers to an unread point by its id alone.
  - A critical point is the exception: it is said again once, alone, as the
    first line of the next message, and marked as repeated. A point is
    critical when the author's next decision or the LLM's next action would
    go wrong without it. A finding that is only interesting is never
    critical.
  - The author answers a repeated point or dismisses it, and a dismissed
    point is dropped for good. At most one point is repeated in a message:
    more than one means the LLM is not choosing.
  - A question or a finding for the author that is written into a file is
    also raised in chat, as a point with its own id. A file is not a place
    to leave something for the author.
  - A fact the author needs gets its own point. It is not left in the
    middle of a longer message.
- If the LLM knows several things it is going to ask, it asks them together,
  not one at a time.
- A decision that needs the author's yes ends the turn. Ask in a few lines,
  then stop: nothing after the question, and no work past it until it is
  answered.
  - The ask is the last paragraph of the message: the numbered point itself,
    ending with the question. It says in plain words what the go would
    change and where.
  - The ask names a file without a link. That is the one exception to the
    rule that a markdown file named in chat is a link.
- Every point in a message starts its line with an id, so the author can
  reply to it alone.
  - The outcome line, a status line and each line of a tldr are points too.
    The author can respond to any line, so no line goes without an id.
  - A number is an action a "go" can authorise, and a letter is a finding
    or a discussion point, so "go for 2" and "B: why?" never collide.
  - An id names one point for the whole session: it is never used twice or
    renumbered, and a point the LLM withdraws is said to be withdrawn.
  - An id stays used when the author did not read its message or discarded
    it. A rewrite of that message takes new ids.
  - Chat is rendered as markdown, which treats a number and a dot at the
    start of a line as a list item and renumbers it, so the author sees a
    different id from the one written. Write `7\.`, never `7.`.
  - The id replaces chat style's bullet marker: `B. text`, never `- B. text`.
  - When asked to label an earlier message, add ids and change nothing else.
