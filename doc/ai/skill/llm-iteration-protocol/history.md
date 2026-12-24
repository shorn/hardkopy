# Why the iteration protocol exists

The rules are in [skill.md](./skill.md). This file holds their reasons.

- Claude Code has a bias to action: it usually starts work on the prompt it
  has, and only sometimes stops to ask questions.
  - The bias has a reason: without it, a session would ask questions and get
    no work done.
  - The author wants the bias when they think they know what they want.
  - On a wrong prompt the same bias often produces make-work: work that
    looks reasonable and that nobody asked for, usually research.
- The author wrote the protocol for the sessions where the bias produces
  make-work.
- The protocol is for work that the author has to review and then correct
  with the LLM.
  - The author reviews everything that goes into their repos, in their IDE.
  - Claude Code is blocked from committing.
  - Work that the LLM gets right first time needs no protocol.
  - The protocol is of less use in vibecoding, where a person accepts what
    the LLM produces without reviewing it.

## When the author switches the protocol on

- The author often does not use the protocol.
  - The author does not start a session under the protocol for a small task,
    or for a task with a proper plan or prompt file.
- A session often derails because the author's prompt gave it bad context.
  - The LLM makes assumptions and does research that is often unnecessary,
    which wastes tokens and time.
- The author then often switches the protocol on, to work the problem out
  with the LLM.
  - They usually do this in plan and prompt files that the LLM writes.
  - The protocol stops the LLM from doing unasked work in the meantime.
  - Sometimes the protocol is more about fixing the author's context than
    the LLM's work.
  - Under the protocol the author sees quickly when their context is sending
    the LLM down a wrong path, instead of waiting twenty minutes to find out.
- The author then usually clears the session and runs those files in a new
  session, without the protocol.
- When the new session has produced a first version, the author switches the
  protocol on again, to review and fix that version.
  - Sometimes the author fixes the prompt files instead and runs them again.
- So the protocol adds to Claude Code's instructions and does not replace
  them.

## What went wrong

- The "why" section of skill.md said that every rule exists to save the
  author's attention, and did not mention make-work.
  - An LLM that read the section saved the author's attention by keeping its
    messages short, and still did research and tests that nobody asked for.
  - The section now gives the purpose of the protocol, and the points about
    attention sit with the rules for chat output.
- The protocol asked for "terse" chat output.
  - The LLM met that by dropping words from each point, and the author could
    not understand the points.
  - The protocol now says that small means few points, and not few words in
    a point.
- The LLM used ids to point back at earlier points, as in "B and C from
  before also apply".
  - The author does not remember what an earlier id stood for, so the
    author could not understand those messages.
  - The chat style rules now tell the LLM to say the earlier point again in
    a few words.
- The protocol told the LLM to restart "in numbered plain steps" when the
  author said they did not understand.
  - The LLM answered with six numbered steps, and the author would not read
    them.
  - The chat style rules now tell the LLM to recap the session when the
    author is lost, and to explain a point from the start when asked.
- The protocol told the LLM to end a report on a finished action with the
  next action it proposed.
  - The author replaced that rule with one that tells the LLM to ask
    together the things it knows it will ask, and called the change a fix
    for drip feeding questions.
  - What the LLM did under the old rule is not recorded.
- The LLM wrote a numeric id as a number and a dot at the start of a line.
  - Chat is rendered as markdown, which takes such a line as a list item and
    renumbers it: "7." and "9." on adjacent lines displayed as "7." and
    "8.".
  - The protocol now tells the LLM to write `7\.`.
