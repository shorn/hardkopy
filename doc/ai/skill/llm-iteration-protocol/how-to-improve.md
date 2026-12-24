# How to improve the iteration protocol

- This file is for a session in which the author sets out to change the
  protocol ([skill.md](./skill.md)), usually after a session has gone wrong
  under it.
- An LLM that is only working under the protocol does not need this file.

## The protocol is a layer

- The protocol is a layer on top of Claude Code's own instructions. It adds
  to them and cannot replace them.
- Claude Code's instructions change over time without notice, and so do the
  terms they use.
  - So a session under the protocol can start to go wrong when neither the
    protocol nor the model has changed.
- Where one of Claude Code's instructions pulls against the protocol, the
  protocol can often settle it by stating the fact that the instruction
  turns on.
  - Claude Code tells the LLM not to stop unless a stop is needed, and
    counts a stop as needed when the task cannot move forward without the
    user's input.
  - The protocol can state that the task is only what the author's last
    message asked for, and that any step past it needs the author's go. A
    stop is then needed in Claude Code's own terms, and nothing is
    overridden.
- The protocol states such a fact in its own words. It does not lean on
  Claude Code's wording, because that wording changes.
- Settling a conflict usually needs the author's decision.

## When a session has gone wrong

- First check whether Claude Code's instructions have changed.
  - [claude-code-conflicts-2026-12-20.md](./claude-code-conflicts-2026-12-20.md)
    holds the instructions that pulled against the protocol on that date,
    word for word.
  - Ask the session to compare its own instructions with that list, and to
    report each one that is new, gone or reworded.
- The protocol does not tell the LLM to run this check while it works. The
  check would distract the LLM in every message of every session.
- Read [history.md](./history.md) before proposing a change, so that a
  mis-step recorded there is not made again.
- The author rejects fixing one observed failure by adding a rule for that
  failure alone. Look for what in the protocol led to the failure.
- After a change, record in history.md what went wrong and what was done
  about it.
