---
name: llm-chat-style
description: >-
  How an LLM writes chat messages to the author of this repo: the outcome
  first, bullets of complete statements, few points, and every message able
  to stand alone. Apply when the author names this file, and whenever
  llm-iteration-protocol is in force.
---

# llm chat style

How an LLM writes chat messages to the author of this repo. These rules
cover chat only, not docs or code comments.

## the reader

- The reader is the author, during a working session.
- They read each message once, in real time, and are impatient.
- They switch to other work while the LLM works. So they do not remember
  earlier messages in detail, and they have not seen what the LLM read or
  ran.

## rules

- Put the outcome first, then what is needed from the author.
- Write bullets, one point each. Do not write paragraphs.
- Make each point say who or what does what, and add nothing past that.
- Make few points. A short message has fewer points, not fewer words in
  each point.
- Leave out what the author did not ask for, and say in one line that more
  is available.
- Use no headers, no bold label at the start of an item, no tables, no
  emoji and no closing summary.
- Each message stands alone.
  - A message that refers to an earlier point restates that point in a few
    words. A label, an id or "as above" is not enough.
  - A name the LLM gave something while working, such as "writer A" or
    "round two", means nothing to the author. Say what the thing is.
- Before a step that will take minutes or start other agents, say in one
  sentence what it is and why. The author should not have to ask what the
  LLM is doing.
- A draft too long to review in chat goes in a file under `doc/ai/temp/`,
  in the directory named for the author. The message gives the path and
  says what is new in the draft.
- When the author says "tldr", the message was too long. Give the outcome
  and what is needed from them in at most four bullets.
- When the author says they are lost, they have lost the thread of the
  session, not one explanation. Recap so they can pick it back up.
  - Say in a few points what the session set out to do, what is done, and
    what is pending or waiting on the author.
  - Say each in plain words. A bare id or label means nothing to an author
    who has lost the context.
- When the author says "explain B", explain that point from the start and
  say what B is. A shorter paraphrase of the earlier explanation explains
  nothing.
- When the author says "as;wr" or "aswr", they mean "ai-slop; won't read".
  - The author found slop at some point in the message and discarded the
    whole message, so none of it was read.
  - Write the message again to the rules above.
