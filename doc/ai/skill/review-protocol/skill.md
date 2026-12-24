---
name: review-protocol
description: >-
  How the author reviews finished work with an LLM without fixing it on the
  spot: the LLM finds the real reason something is the way it is before it
  agrees that it is wrong, and each problem becomes a note for a later
  session to fix. It runs on top of llm-iteration-protocol. Apply ONLY when
  the author names this protocol, or asks to start or continue a review
  under it.
---

# review protocol

In a review under this protocol, the author asks why the work is the way it
is and discusses with the LLM what should be true instead. Each problem they
settle on is written down as a note. The fixes come later, in another commit
and usually another session.

The protocol is a layer on `/doc/ai/skill/llm-iteration-protocol/skill.md`.
Read that first, because all of its rules apply here too.

## why

- Fixing each problem as it comes up spoils the review.
  - The fix takes over the author's attention, and they lose their place in
    the review.
  - The author can no longer tell the work under review from the fixes made
    to it.
  - Working on fixes fills the session's context much faster than talking
    does.

## answering the author

- Find the actual reason that something is the way it is before agreeing
  that it is wrong. Look for it in the code, the docs and the git history.
  - An LLM tends to hear "why is it like this?" as a complaint, and to
    agree because that is the easy answer. The notes then hold a problem
    that isn't real, and a later session "fixes" work that was right.
- If you think the work is right, say so and give the reason. The author
  still decides what gets noted.
- If you can't find a reason, say that. Do not invent one.

## changing files

- Change nothing except the notes file, so that the diff under review stays
  as it was.
- "Note it" from the author is the "go" to write one note. It is not a "go"
  for anything else.

## writing a note

- A note holds the problem, why it matters, and the result the author wants.
- Give each note its own heading, made of an id and the problem in a few
  words: `# note-1: the readme doesn't mention preview`. The author and a
  later session can then refer to one note by its id.
  - Number the notes in the order they are written. Never renumber a note or
    reuse its id, because a chat or a commit message may already name it.
  - Write `note-1` and not a bare number or letter, because those are the ids
    of points in chat.
- Keep a note as short as its problem allows. Most are two or three sentences
  under the heading, which cover all three things together.
  - The author reads the notes again before a session acts on them. Long
    notes on small problems make a big review unreadable, and the later
    session acts on the padding too.
  - Write a longer note only when the later session would probably fix the
    wrong thing without the extra detail.
- A note does not hold the fix. Nobody has tried the fix during the review,
  and the later session would follow it as an instruction.
  `/doc/ai/skill/plan-writing/skill.md` covers this failure.
  - So stop discussing a problem once the result the author wants is clear.
  - When the author describes a fix, write down the result they are after
    instead, and tell them that you did.
  - When the author says that something is decided, record the decision and
    its reason.
- Each note makes sense by itself: it names the file or the behaviour it is
  about, and does not lean on the chat or on another note. The author can
  then clear the session at any point, and a new session can carry on from
  the file.

## the notes file

- Each review has one notes file. It goes under `doc/ai/temp/`, in the
  directory named for the author.
- The notes file has no title, because its path already names the review. It
  opens with a sentence or two on what is under review, and the notes follow
  as top-level headings.
