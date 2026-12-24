---
name: doc-writing-style
description: >-
  How to write documentation and code comments in this repo, for human and
  LLM writers: who the reader is, the two faults of padding and
  over-compression, every point a complete statement, a rule with its
  reason, project terms, references to durable files, bullets as the default
  form, and length set by content. Apply when writing or revising any doc or
  code comment. Ephemeral writing, such as a plan or a prompt, takes some of
  these rules, and the last section says which.
---

# Writing rules for LLMs and humans

These rules cover documentation and code comments in this repo. They double
as the prompt for whoever writes them, human or LLM, because writing left
unspecified reverts to the internet's default register.

## The reader

- The reader is cold: they have this repo checked out, and nothing else in
  front of them.
  - They do not have the writer's session in mind: what was read, said,
    decided or named while the text was written.
  - They will follow a link. They will not search the repo to work out what
    a sentence means.
  - They have forgotten, or never knew, what a project term means and why a
    rule exists. So the text carries both: the meaning of a term and the
    reason for a rule.

## The two faults

- Padding is words the reader does not need: filler, decoration, or a
  restatement of what the code already says.
- Over-compression is meaning the reader needs that stayed in the writer's
  head: a point with no subject, a term nobody defined, a rule with no
  reason.
- Both are faults, and a text can have both at once. Making a text longer
  does not cure over-compression, and making it shorter does not cure
  padding.
- One test covers both: a word stays if the reader would lose meaning
  without it, and goes if they would not.
- When unsure whether the reader needs a word, keep it. A reader gets past
  one extra word, and cannot supply a missing one.
- A writer cannot see over-compression in their own text, because they know
  what they meant. So check each point against the page alone. Does it say
  who does what? Does a rule give its reason? Is every project term defined
  or linked?
- Those checks only find what is missing. A text can pass every one of them
  and still be hard to read. So read each sentence once more at reading
  speed, as the reader. Rewrite any sentence that needs a second reading,
  and any that is not how one engineer would say it to another.
- Existing docs and comments are not models of style. Where one differs from
  these rules, the rules win. Reading existing text pulls a writer toward
  its style, so read it for what it says and do not copy how it says it.

## What to write down

- State only what the code and the tree cannot.
  - A doc that restates what the reader can already read is a maintenance
    burden, not documentation.
  - The test: if a routine change to the tree would make the sentence
    false, the sentence is already wrong.
  - So write no counts, no file inventories and no list that mirrors a
    directory. They read as precise, and they are the first things to go
    stale.
  - The reader can run `ls`. What they cannot run is why.

## Every point is a complete statement

- Each point says who or what does what.
  - Over-compressed: "no retries on writes, not idempotent". It does not
    say what must not retry, or whether it is a rule or a description.
  - A reader can often work the meaning out from the surrounding text and
    files. That is work they should not have to do, and they may settle on
    a meaning the writer did not intend. An LLM reader makes the same
    mistake, and a long session makes it more likely.
  - Complete: "the client must not retry a write: a retry can apply the
    change twice".
  - The fix adds the missing subject and consequence, and nothing else.
- A point names its own subject, or takes it from its parent. Nothing else
  supplies a subject.
  - The parent is the bullet above it, or the sentence that introduces the
    list. A point and its parent read together as one statement.
  - A heading is not a parent. The first point under a heading names its
    own subject, and no pronoun refers back to a heading.
  - A code block, a command or a table above the point is not a parent.
    Over-compressed, under three commands: "expect 8 to add". Complete:
    "the plan should list 8 resources to add".
  - The writer checks this by finding the subject's words in the point or
    its parent. Asking "is this clear?" does not work: to the writer it
    always is.
  - A code comment is an exception: its subject can be left out when it is
    plainly the thing the comment sits on. In a file's header comment,
    "Must not import from `src/page/`, because those files import this one"
    needs no subject.
  - An instruction is another exception. Its subject is the reader, so
    "name each helper for its intent" is complete as it stands.
  - Name the subject in full once. After that, inside the same bullet and
    in its children, a short name is enough: "the interface". Repeating
    "an interface with one implementing class" in every sentence reads as
    machine output.
- Complete does not mean a grammatical sentence. Once who, what and why are
  on the page, every further word is padding.
  - An item that only names something, such as a file, a value or an
    option, can be the name alone.
- A rule gives its reason, which is what breaks if the rule is ignored.
  - Without the reason, the reader cannot tell whether the rule still
    applies.
  - A word like "load-bearing", "deliberate" or "important" says that a
    reason exists without giving it.
  - If the reason is not known, say so. Do not invent one.
- Name the thing, not its category.
  - "Shared helpers and types" names two categories, and the reader still
    does not know what the file holds. "Date formatting, and the types of
    the two API error responses" tells them.
  - Use a name the reader can look up, a path or an identifier, in place of
    a description of it: "`db/migrate.ts`", not "the migration tooling".
  - Name only what the point depends on. The rule against inventories
    above still holds.
- Leave the session out of the text.
  - Do not use a label that was coined during the session.
  - Do not answer an objection the reader has not raised. A parenthesis
    that defends the text is a reply to someone in the session.
  - Do not describe the change. What changed belongs in the commit message,
    and the text describes what is there now.

## Terms

- A project term is a word or phrase with a meaning specific to this repo.
  An ordinary word given a special meaning counts, and is the easiest to
  miss: "facts", "policy", "verb".
- Every project term is defined in a durable doc somewhere in the repo.
  The reader can then look it up, or ask an LLM for the definition and get
  the real one instead of a guess.
  - A term that is used in many places and defined in none is not defined.
    Add a definition to the doc that owns the subject, or use plain words.
- A term in common use across the project needs nothing more than that.
- Any other term gets help at its first use: a link to its definition, or
  its meaning in a few words. When in doubt about which kind a term is,
  give the help.
- Do not coin a term for something mentioned once or twice. A new term
  costs the reader more than the plain words it replaces.
- A code identifier or a file path needs no definition, because the reader
  can open it. A standard engineering term needs none either.
- A tool's own wording is not a standard engineering term. A phrase from a
  command's output or an error message is quoted as the tool prints it, and
  the point says in plain words what it means.
  - The reader may know the tool less well than the writer does.

## References

- Every reference resolves to a file, a document or common engineering
  knowledge.
- Reference only durable files. Content under a `doc/ai/temp/` directory is
  ephemeral and will be deleted one day.
- Link the exact file when it is the single answer and a stable one. Link
  the directory when the reader needs orientation, or when the file that
  holds the answer will change.

## Form

- Default to bullet points.
  - Make one point per bullet: one fact, constraint or decision, together
    with the reason or consequence that completes it. That is often two or
    three short sentences. Do not give each sentence its own bullet.
  - Bullets keep the points separate, so the reader can take them one at a
    time, and they leave the writer the least room for filler.
  - A bullet is still a complete statement. Being in a list does not excuse
    over-compression.
- Nest to show hierarchy.
  - A child elaborates, constrains or gives evidence for its parent.
  - Use one or two levels. Deeper nesting hides structure instead of
    showing it.
- Headings are the same tool at document scale. Promote a bullet to a
  heading when its children outgrow it.
- Use prose only for relationships that nesting cannot show: cause,
  trade-off or sequence between points.
- Emphasis marks a contrast or a term at first use, never structure.
  - Bullets, numbers and headings already carry structure. Bold on the lead
    phrase of every list item marks nothing, because uniform emphasis is
    none.
  - The tell is emphasis applied once per item instead of once per point
    made. It is the register an LLM reverts to without this rule.
  - The same goes for the rest of the decorative kit: emoji, rules between
    sections, and a closing paragraph that restates the bullets above it.
- The register is plain technical: short sentences, worded the way one
  engineer would say them to another.
  - A rule or an instruction is written as an instruction: "name each
    helper for its intent", not "each helper is named for its intent".

## Length

- Length is set by content.
  - A doc is written once and read many times.
  - It is finished when the facts, constraints and decisions are stated.
  - Each stated fact is paid for on every change near what it describes: it
    is re-checked then, or it goes false silently. So a fact not worth
    maintaining is not worth stating.
  - A doc edit is as often a deletion as an addition. When the thing
    described goes away or gets simpler, the doc shrinks.
- Shorten a text by removing points, not by cutting a point down until the
  reader has to guess.
  - A point cut down that far still has to be maintained, and it no longer
    tells the reader anything.
  - So a length limit counts points, never lines or words.
- When a change makes a statement false, correct the statement or delete
  it. Do not make it vaguer: a vague statement cannot be checked against
  the code, so nobody notices when it is wrong.

## Code comments

- These rules bind code comments. A comment is documentation that happens
  to sit in a source file.
- A comment states why, or a constraint that is not visible in the code. It
  never states what the code already says: a restating comment is a
  maintenance burden, not documentation.
- At worst, a comment is a summary of the function, class or file that lets
  a reader get the gist without navigating to the code, for example through
  an editor's quick-documentation shortcut. Preferably the code unit is
  focused enough that its name does that.
- A comment that makes one point is one statement and needs no bullet.
- Two rules under References do not bind a comment: "reference only durable
  files" and "link the exact file". A comment names the modules beside it,
  and the build checks those references.

## Ephemeral writing

- Ephemeral writing is written for one job and never maintained: plans,
  prompts, session scratch, and everything under a `doc/ai/temp/`
  directory. It is deleted at some point after the job is done.
- It takes the rules about the reader, complete statements, terms, form and
  length. It does not take the rules under "What to write down".
- It does not take "reference only durable files" or "link the exact file"
  either. Those two guard against link rot, which does not matter in a
  file that will be deleted.
- So a prompt names the exact file or section its reader needs. The limit
  on that is micromanaging the reader, not link hygiene.
