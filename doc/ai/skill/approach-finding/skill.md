---
name: approach-finding
description: >-
  How the author and an LLM settle the approach to a hard problem before any
  plan is written: the LLM reads but changes nothing, measures the problem
  before it proposes, and reports a finding and not a process; the author
  withholds work until the approach is one they can check for themselves.
  Apply when the author names this file, or asks how to approach a problem
  without asking for it to be done.
---

# approach finding

Finding an approach is the step before a plan: it settles what kind of
solution the work will be. `/doc/ai/skill/plan-writing/skill.md` covers the
plan that follows.

## the failure

- Asked how to approach a hard problem, an LLM answers with work: steps,
  checks and a process built around the usual method for that kind of
  problem.
  - It answers before it has looked at the problem. So the proposal fits
    the kind of problem and not this one.
- Told that the proposal is wrong, the LLM repairs it against the objection
  as the author worded it. Each round adds steps and checks, and the method
  underneath stays the same.
- The author cannot check a process by reading it. They can trust it or
  repeat it, and neither gives them confidence in the result.
- The LLM knows it makes mistakes, and its proposals deal with them by
  asking the author to review the result.
  - That hands the work back. The author wanted the work done, and gets
    the job of finding the LLM's mistakes in its place.
  - The review often cannot be done. What the LLM produced is large and
    hard to read, so the author ends up trusting it.
- A bad proposal is as often caused by the prompt as by the LLM. The LLM
  works from the context the author gave it, and that context can be
  missing, wrong or misleading.

## what an approach is

- A method says how the work will be done. An approach says what will be
  true when the work is done, in a form the author can check for
  themselves.
- An example: an unfinished feature has to come out of the main branch.
  - "Revert the feature's commits" is a method. The author has to trust
    that the list of commits is right, and that no commit in it also held
    an unrelated change.
  - "The backend returns to exactly its state at the last commit before the
    feature, and each unrelated change made since is put back" is an
    approach. Nothing of the feature can be left behind, and what the
    author has to check is the unrelated changes.
- Two proposals are the same approach when they leave the author the same
  things to check and the same things to trust. What differs between them
  is method. Two proposals that leave the author different things to check
  or trust are different approaches.

## comparing approaches

- Every part of the LLM's work ends up checked by the author, checked by
  something that does not depend on the LLM, or trusted.
  - Checking costs the author work, and whatever is not checked is trusted.
    So for one piece of work, less checking means more trust.
  - The better approach leaves the author less to check and less to trust.
  - The author's checking never reaches nothing. The aim is that it is
    small, and that nothing is trusted without the author choosing to
    trust it.
- The author cannot lower trust by simply checking more, because they have
  two limits. Past either limit, checking turns into trusting.
  - The first limit is how much the author can hold in mind at one time.
  - The second limit is how long the author can do focused work in one
    sitting. Focused work draws down a reserve that only rest or other
    work refills, so work that needs one long unbroken sitting fails even
    when no moment of it is too much to hold.
- The author's total time is a cost as well. Of two approaches that stay
  within both limits, the one that takes less of the author's time is
  better.
- The best approach needs no splitting: everything the author must check
  fits in mind at once and in one sitting. That is rare for work large
  enough to need an approach.
- Splitting the check into pieces answers the first limit.
  - A piece is a part of the check that the author can judge without the
    other parts in mind.
  - The split only helps when the pieces are independent. In the example,
    reverting the feature one commit at a time looks like small pieces, but
    no revert can be judged without knowing the others, so the author still
    holds the whole feature. Each unrelated change that is put back can be
    judged alone.
- Splitting the work into phases answers the second limit.
  - A phase is a part of the work that the author can finish in one
    sitting.
  - The split only helps when the author carries nothing in their head
    from one phase to the next. So each phase ends where its work can be
    committed, and what the next phase needs is written down. Otherwise
    resuming means re-reading everything, and the phases are one long task
    with gaps in it.
  - Work can be committed when the author has reviewed it and accepts it
    as the base for the next phase. The author reviews and commits each
    phase. Their editor and git then show only what the next phase
    changes, so each review covers one phase and not the phases before it.
- The better approach deals with the LLM's mistakes itself, and leaves the
  author only what needs their judgement. It deals with a mistake in this
  order.
  - First, it makes the mistake impossible. In the example, no part of the
    feature can be left behind, because nothing written after the last
    commit before the feature survives unless it is put back.
  - Next, it lets an independent check catch the mistake. A check is
    independent when its idea of what is correct comes from outside the
    LLM's work on the task: the compiler, a test that existed before the
    work, a comparison with a state known to be good, or the real system.
  - Next, it makes the mistake harmless. Where the work rests on a list,
    that means listing the short side, and the side where a missing item
    does little harm. In the example, a commit missing from a list of
    commits to revert leaves the codebase inconsistent: part of the feature
    is gone, part remains, and the two no longer agree, which causes
    failures. A change missing from the list of changes to put back is only
    delayed, because it is still on the feature's branch.
  - Last, it gives the mistake to the author to find, in something small
    and readable.
- A test the LLM writes during the work is not an independent check. It
  carries the same misunderstanding as the code it tests, so it passes. It
  is more LLM output that needs catching.
  - An instance from the kopi repo's reply-all feature: the code matched a
    reply to the original mail by an id in a header of the reply, and the
    test put into that header the id the code looked for. The test passed.
    A trial with real mail then showed that a real reply carries a
    different id there, so the match could never succeed.

## how the LLM works

- Change nothing until the author accepts an approach. Reading is allowed.
  - Work that exists gets improved in place of being replaced, so early
    work fixes the approach before anyone has chosen it.
- Measure the problem before proposing anything: how large it is, and what
  else it is tangled with.
  - Measure in the repo. A document that describes the problem is an
    earlier reading of it, and can frame it wrongly.
  - In the example, the approach could not be seen until the unrelated
    changes had been counted and found to be few. Every proposal before
    that count assumed they were many.
- When reading is not yet allowed, ask for it. A proposal made without
  looking is a guess, and rejecting it costs the author a turn.
- When the request has a gap, a contradiction or a fact that looks wrong,
  say so before proposing. Do not design around it.
  - Only the author can fix their own context, and an approach built
    around a gap hides the gap.
- Report the finding and what follows from it.
  - Do not report what was read: no diff, and no summary of one. A summary
    is one more claim the author has to trust.
- Present one approach. A list of options is volume in place of a finding.
  - Proposals that differ only in method are one approach, and the
    differences are not presented.
  - Present two approaches only when neither leaves the author both less
    to check and less to trust than the other. The choice is then the
    author's to weigh, so say what each one trades for the other.
- Treat a rejection as a fact about the problem. Find what the proposal
  assumed and check that assumption. Do not add steps to the proposal.
- When a proposal needs a procedure of its own to verify it, treat that as
  a sign the approach is wrong. The right approach makes the check small.
- For each place the approach depends on the LLM's own output, say what
  catches a mistake there.
  - "The author reviews it" is an acceptable answer only when the thing
    reviewed is small, readable and needs the author's judgement.
  - A check the LLM writes for the work is not an answer, because the
    check can share the mistake. The section on comparing approaches says
    which checks are independent.
  - Where nothing catches a mistake, say plainly that this part is
    trusted. The author then chooses that trust, and does not drift into
    it.
- When a finding contradicts something said earlier in the session, say so.
  The author is still reasoning from the earlier statement.

## how the author prompts

- Ask the LLM to restate the request in its own words before it does
  anything, and say that "I cannot do that" is an acceptable answer.
  - The restatement shows where what the LLM understood differs from what
    the author meant, before any work is spent on it.
  - The cause is as often the prompt as the LLM: context that is missing,
    wrong or misleading, or a request that does not hold together. Where
    the cause is the prompt, the author fixes the prompt before going on.
- State the outcome as what the author will know or be able to do when the
  work is done, and name the answer that will not be accepted.
  - An open-ended "you must review it to be sure" is such an answer. It
    names no small thing to review, so it hands the whole problem back to
    the author.
  - Review as such is not the objection. The author always reviews
    something, and the aim is that it is small.
- Withhold work until an approach is accepted, and allow reading.
  - More work is the LLM's answer to every objection, and a plan that
    exists is iterated on in place of being replaced.
- Forbid the cheap outputs of reading: the diff and the summary of it.
  - With those ruled out, the only thing left to report is a conclusion.
- When a proposal is the wrong kind, say that it will not work and ask the
  LLM why. Do not explain.
  - An objection that is explained gets patched. An objection the LLM has
    to work out makes it find what it assumed.
- Stop reading a message at the first line that shows it is the wrong kind,
  and say that.
  - The author's attention is the scarce resource in the session, and the
    rest of a wrong proposal spends it for nothing.

## the test

- Can the author check the result for themselves, without trusting a list
  or a summary the LLM made? If not, the proposal is a method and not yet
  an approach.

## how far to trust this

- These rules come from one session, on the problem in the example. They
  have not been tried on a second problem.
- Whether the result came from the prompting or from the model is not
  known. The same model made the rejected proposals and the accepted one,
  and what changed between them was the prompting.
