# Handover: write out the technical concept model

## Where it's up to

Written on 2027-01-02. The model exists, in [/doc/concept-model/](/doc/concept-model/readme.md), so don't write it again.
From "The goal" on, this file is the original handover for writing the model, and that work is done. Where the notes and
the definitions differ, the definitions are newer.

- The author has read `definitions.md`, and said that it seems okay. They haven't said that they've read the other files.
- Done on 2027-01-02, and committed by the author in `26d32f7`:
  - The author agreed to every term that was marked as a draft, and the marks are gone.
  - A redirect can't lead to another redirect. The author agreed to that as a precaution that can be relaxed, because
    nobody has had a problem with a loop. `delivery.md` says that a loop through the web-host only shows in a test
    deploy.
- An LLM that had only the definitions got every question in the quiz right. That was before redirect, and enhance and
  replace, were reworded, and before the changes above. The quiz hasn't been run again.
- Nothing about the model is waiting for the author.

## What's next

The author wants to do the image work next ([notes](../image-types/notes.md)), and to fix the model as problems with it come
up. For the terms, read `definitions.md`, and not the older notes that the image notes link to.

- Nothing has been done on it: no code, no plan and no test.
- The image notes have two parts:
  - More kinds of image, such as `.webp`. An LLM suggested it, and the author hasn't said yes or no.
  - The source-model. The author wants it. On 2027-01-02 they called it a big change, and said that they're happy to do it
    now.
- When they said that they're happy to do it, the author also said that the LLM seemed to have no idea what it was doing
  with the images. They were right, and that hasn't been put right. So don't start from a plan, and don't tell the author
  that it's ready. They haven't asked for a plan.
- These come from reading the code, and nobody has tried them out:
  - The list of kinds is `imageExtensions` in `hardkopy/internal/content-type.ts`. Images in TSX, pictures in markdown,
    the types for tsc and some error messages all use it.
  - Hardkopy can see what the pages import, from Vite's module graph. Nothing in Hardkopy records the files that only a
    stylesheet or an island's script refers to. Vite finds those in browser-compile, and dev has no browser-compile.

After the image work, the author probably wants a rule in `agents.md` for every session that writes code. It isn't written
or agreed yet, and the image work is where it gets tried:

- Keep the concept model in mind, and stay close to it in the code that you write.
- If that would take a big refactor, don't start it. Tell the author, who can say yes to it, or have it written down for
  later.
- Suggested, and not agreed: a clash that's left for later goes in `deviations.md`, and `bug.md` stays for ordinary bugs. If
  it's the model that seems wrong, tell the author, and don't work around it in the code.

## What went wrong in the last session

The author ended it because the LLM had lost the plot. It was working under the
[iteration protocol](/doc/ai/skill/llm-iteration-protocol/skill.md).

- It took a remark as a request. The author said that they were happy to do the refactor now, but that the LLM didn't seem to
  understand the images. The LLM took that as a go for a plan, and read code for a long time. If the author hasn't asked
  for something, ask what they want.
- It got lost in its own example. The author never asked about photos, and had to ask why they were being talked about. When
  an example doesn't work, go back to the question.

## The goal

- Hardkopy has a technical concept model that's short enough to read in one go, and that somebody who works on
  Hardkopy can use without the notes.
- It's a directory. It has one file with all of the definitions, a `deviations.md`, and whatever explanations
  are needed beside them. The notes say what each is for, under "Where this is going".
- A person or an LLM who reads only the definitions means the same thing by each term as the author does.

## Decisions

The author made these, so don't reopen them.

- It's for people who work on Hardkopy, and not for users. Users may get something on top of it later.
- It's only Markdown files in the repo, which maintainers read as they are. It doesn't go on the doc site, and
  no other documentation changes because of it.
- It goes in `/doc/concept-model/`, at the top level of the repo, because it covers more than the Hardkopy package:
  deploy-time, web-hosts and the consumer-project are in it too. The title inside says "technical concept model" in
  full, which is too long for a path.
- It describes Hardkopy as it's meant to be. Where the code isn't like that yet, `deviations.md` says so, and
  the term has a small link to it.
- `deviations.md` also lists where the documentation uses a wrong term or says something that's wrong, and the
  intro docs above all. The notes only have the ones that came up in the chat, so the docs still have to be
  gone through. They're only listed, and not fixed.
- All of the definitions stay in one file, because an LLM that reads only part of them makes up the rest.
- Each definition has an example. The author said that several concrete examples next to each other help them
  most.
- Terms of several words are hyphenated, in bold where they're defined, and in plain text everywhere else.
  Backticks are only for code.
- Component styling has no answer yet, and the model says so openly. How it works today isn't a design.
- No code changes, and no renaming in the code. That's what the deviations are for.
- The model doesn't mention the chat, or how a term was arrived at.

## Not decided

- Everything that the notes mark as a draft, or as suggested and not agreed. Ask the author about the ones that
  the model can't do without, and leave the others out. Don't turn a suggestion into a fact.
- The words under "Words with no definition yet" in the notes.

## How done is checked

- The author reads the definitions, and agrees with each one.
- An LLM that has never seen Hardkopy gets the file with the definitions and nothing else, and answers the
  questions in [quiz.md](./quiz.md). A wrong answer means that a definition is unclear.
  - Don't read the quiz until the definitions are written, and don't write the definitions to fit it.

## Out of scope

- The image work, the source-model, `publishAsItIs`, and any other deviation.
- Designing component styling, or how a site would control delivery.
- Changing any other documentation. That includes the Terminology section on the Model page of the design docs, which
  has older terms, and which this should replace one day.

## Traps

- **Squeezing a definition until it's useless.** The author expects this to be the hard part. Leave out a point
  before you cut one down. An example is worth its space.
- **Using a second word for the same thing.** It happened all through the chat, even after the terms were
  agreed, and the author couldn't follow any of it. The notes have a list of rejected terms. Check your text
  against it.
- **Long messages to the author.** They've said that they mostly read the first sentence or two. Ask one thing
  at a time.
