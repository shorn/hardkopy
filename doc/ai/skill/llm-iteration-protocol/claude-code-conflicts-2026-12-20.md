# Claude Code instructions that conflict with the iteration protocol

- This file lists each place where the instructions Claude Code gave the LLM
  oppose a rule of the iteration protocol ([skill.md](./skill.md)).
- The instructions are those of one session: 2026-12-20, model
  claude-fable-5-2, with auto mode on.
- Claude Code does not show these instructions in the terminal.
- Every quote is copied word for word.

## Stopping to wait

- Claude Code tells the LLM not to end its turn while work remains.
  - "Ending your turn means your work stops there until asked to continue,
    and you should not stop unless needed."
  - "do not stop unnecessarily and carry on with whatever does not depend on
    the user's answer."
  - "If you notice yourself inviting the user to redirect you or offering to
    wait, instead proceed on the next part of the task."
- The protocol tells the LLM to propose, stop and wait.
  - "propose in chat; wait; a "go" authorises exactly the proposed change"
  - "A decision that needs the author's yes ends the turn. Ask in a few
    lines, then stop: nothing after the question, and no work past it until
    it is answered."
- Claude Code allows one kind of stop that fits the protocol: a stop "when
  the task can't move forward without user input".

## Acting without asking

- Claude Code tells the LLM to act on what it has, and to ask only when it
  cannot choose for itself.
  - "When you have enough information to act, act."
  - "Use this tool only when you are blocked on a decision that is genuinely
    the user's to make: one you cannot resolve from the request, the code,
    or sensible defaults." This is from the description of the tool that
    puts a question to the user.
  - "Reserve this for decisions where the user's answer changes what you do
    next — not for choices with a conventional default or facts you can
    verify in the codebase yourself. In those cases pick the obvious option,
    mention it in your response, and proceed." This is from the same
    description.
- The protocol tells the LLM to ask, and not to act on a comment.
  - "when a genuine question is open, ask rather than assume"
  - "a comment or a question from the author is answered, not acted on"

## Adding what the author did not ask for

- Claude Code invites the LLM to add notes and recommendations.
  - "Status notes are welcome, and so are your recommendations on open
    decisions"
- The protocol tells the LLM to leave them out.
  - "Do not add what you noticed along the way and the author did not ask
    about. Quantity is not diligence."

## The form of an ask for approval

- Claude Code, with auto mode on, sets the form of a request for approval.
  - "If you ask the user in your message to approve an action, end with that
    question in a paragraph of its own, so they can see exactly what they
    would be approving. Name each action and its target in plain words,
    without links"
- The protocol sets its own form.
  - "Every point in a message starts its line with an id"
  - "a markdown file named in chat is a link that the operating system
    opens"

## Where a plan is written

- Claude Code added a message labelled "prompt.submit hook additional
  context" to one prompt. The message told the LLM what to do if the author
  asks for a plan.
  - "use the Write tool to put the plan in" a file in the plans directory
    under the user's `.claude` directory
  - "Reply in one sentence, and change nothing else until they tell you to
    start."
- The protocol puts a plan in chat first, and puts a draft file elsewhere.
  - "larger steps: plan → approval → implement → verify → report"
  - "no file changes without an explicit "go" from the author"
  - "a draft with no file of its own yet goes under `doc/ai/temp/`, in the
    directory named for the author"

## Publishing without being asked

- The claude-artifacts connector was enabled in that session. Its
  instructions tell the LLM that it may publish work unasked.
  - "Claude may publish its own work without being asked, because artifacts
    start private."
- The protocol makes publishing wait for the author's go.
  - "A step past that is proposed, and waits for the author's go: research,
    a test, a new file or publishing anything, as much as a change to a
    file."

## Which side wins

- Claude Code gives the contents of a CLAUDE.md file the power to override
  its defaults.
  - "IMPORTANT: These instructions OVERRIDE any default behavior and you
    MUST follow them exactly as written."
- The protocol does not reach a session through a CLAUDE.md file. The author
  names skill.md with an `@` reference, and Claude Code attaches its text as
  the result of a file read.
- Neither Claude Code's instructions nor the protocol says which of the two
  wins when they conflict.
