---
name: mechanistic-explanation
description: >-
  Generate a mechanistic explanation — an account of how something works from which
  its behaviour can be derived, not a classification of what category it belongs to.
  Its compact form, when the thing is a concept or term, is a mechanistic
  definition. Use whenever the user asks you to define or explain a concept,
  mechanism, system, or term ("what is X", "how does X work", "explain X"), and
  ESPECIALLY when they reject a draft as vague, circular, "explaining nothing", or
  ask "how?". Apply it before writing the explanation, not after the user pushes
  back. Default explanations decay into labels — naming the category instead of
  giving the mechanism — and this skill exists to prevent that.
---

# Mechanistic explanation

These three build on each other; the first carries the weight.

- **Explanatory power**: the degree to which a statement's consequences can be *derived* from it rather than looked up — measured by how much true, unstated behaviour follows. Zero means you can only recognise or classify the thing. More means more behaviour falls out per word.
- **Mechanistic explanation**: an account *with* explanatory power, whose content is the mechanism — state the parts and how they act, run it forward, and the consequences fall out, including ones you were never told. (An established idea in philosophy of science and science-education research: a mechanism is *how underlying structure and activities account for observable changes in a system.*)
- **Mechanistic definition**: the compact form, when the thing is a concept or term — a definition *with* explanatory power, whose content is the mechanism, so the thing's behaviour is **derived** from the statement, not **recalled**.

All three are constantly mistaken for what they are not:

- a **gloss** (dictionary one-liner): lets you recognise the word, not predict the thing.
- a **tutorial**: motivation, problem-framing, examples — fat, slow, and not the thing itself.
- a **label / classification** ("it's an observer pattern", "a kind of cache"): zero explanatory power — it forwards the question to knowledge the reader may not have.

The target is explanatory power: give the mechanism, and the consequences fall out.

## When to apply

Reach for this when the value of the thing is in its **behaviour** — what it does and what follows from it. Signals:

- the reader says so, or signals they learn this way — they want to *use, predict, or build with* the thing, not just recognise the term.
- the **"explains nothing" / "how?"** feedback — a correct detector firing on a forward-reference.
- the subject is mechanism-shaped: a system, process, or construct whose point is what it *does*.

Don't force it when there's no behaviour to derive — a convention ("404 means not found"), a bare fact, a name, a judgment. There the gloss or the classification *is* the honest answer, and manufacturing a mechanism is the inverse error.

## The one test: does it explain, or does it label?

A draft **explains** when the reader can predict behaviour they were never told. It
**labels** when it names a category and stops, leaving the reader to recall what
that category means and transfer it.

Apply it by asking of any draft: **what does this predict?**

- Predicts **nothing** → a label wearing a definition's clothes. Reject.
- Predicts something **false** → wrong, and the fastest way to kill a bad draft. ("X is read via `.value`" predicts every framework uses `.value` → false for Solid's `count()` → dead.)
- Predicts **true things you didn't state** → it's doing its job. Keep.

Worked example. *"A signal is a value whose reads and writes run code, so reading
subscribes the current reader and changing it notifies subscribers."* From this,
unprompted, you can derive: read it inside a computation → that computation re-runs
on change; read it outside any computation → nothing subscribes, the change is
silent; write an equal value → no notify, no work. None of that was stated; all of
it is derivable. That is explanation.

## The default enemy: the label trap

Left alone, **every** explanation decays into a label. Classification is the path of
least resistance — true, short, and it feels like an answer. "It's an X" is the
gravity well, for the writer and the reader both. This single failure accounts for
most explanations that are technically correct and useless. The explain-vs-label
test exists to catch the thing you will otherwise produce by default, every time.

## Secondary tests (only once it already explains)

These refine an account that is already mechanistic. They do not substitute for it.

- **Whole-category-true.** Name a member it's false for. If you can, you've explained the prototype, not the category — restate in terms of the *operation*, not its *surface form*. (`.value` is one surface; "reads run code" is the operation, true across all of them.)
- **Zero-waste.** Delete each clause. If the meaning survives, that clause predicted nothing — cut it. Compression toward the generative core and removing padding are the *same move*, which is why "minimal" and "explanatory" never actually conflict.

## Process — this order is the accelerator

1. **State what it does — the mechanism — in plain words, built only from things simpler than itself, never from its neighbours.** Down onto primitives (value, read, code-runs) = explanatory; sideways at a peer ("like an observable, but…") = a label that forwards the question. Do this first and it comes out explain-not-label and self-contained for free; it's the step most often skipped in favour of reaching for a pattern name or a "like X but…".
2. **Verify whole-category-true.** Walk the hardest instances; if one breaks it, restate to the *operation*, not the surface form of any one of them.
3. **Only now compress with standard terms** — and only where the term doesn't cost self-containment. Move a term to a one-line prereq *only if* it is genuinely already-known *and* the move shortens the body. Never name a thing and also respell it.

## Before showing it — not after pushback

The tests above catch a weak definition on the page. These catch what they can't see — misused terms and bad revision moves:

- redefined a standard term to fit, instead of using it as it's used
- labelled the core idea a "prereq" — the payload masquerading as setup
- hedged or shrank scope ("mostly", "in this case") instead of stating it plainly
- fixed one constraint and silently broke another
- reached for a new phrasing instead of naming what was *wrong* with the last
- met "that explains nothing" / "how?" with reassurance or more words, not more mechanism
