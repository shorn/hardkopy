# plan: documentation for people

Hardkopy's current docs were written for Claude. This is the plan for new ones, written for
people.

- The author says when to start, and isn't around after that, so nothing waits for them.
  Whatever only they can answer goes in one short list, which they get at the end.
- `/doc/ai/skill/plan-writing/skill.md` says how to act on a plan.

## the goal

Three sets of docs, each for one kind of reader, as plain Markdown under `doc/`. Which files
there are, and what goes in each, is up to the session that writes them.

- `intro/` is for somebody who has never heard of Hardkopy.
  - It sells Hardkopy to them, honestly. It has the content of a landing page, and the
    philosophy: why Hardkopy exists, and why it's the way it is.
  - Afterwards, they can say what Hardkopy is, and why they would or wouldn't use it.
- `use/` is for somebody building a site with Hardkopy.
  - It covers getting set up, everyday work on a site, putting the site online, and how a
    project depends on Hardkopy through git: installing it, updating it and forking it.
  - Afterwards, they can do all of that without reading Hardkopy's source.
- `maintain/` is for somebody changing Hardkopy itself. That's the author after some months
  away, or somebody who forked it.
  - Afterwards, they can find the code they need, change it without breaking anything, and see
    the change in a real site.

## decisions

1. Quality matters, and quantity doesn't. This is the least documentation that meets the goal.
2. The readers are people who don't know the project, and not LLMs.
3. Only the content matters for now. It gets turned into websites and other things later. If
   the content needs a certain layout, a note to the author says so.
4. All the content comes out first, however badly it reads. An LLM can't write something and
   judge whether it's readable at the same time. So the judging comes later, and whoever does
   it didn't write the text. The passes after the first one are up to the session.
5. Sub-agents are fine, and so are as many rounds as it takes. Cost is no reason to stop.
6. The current docs stay as they are.
7. The `doc-writing-style` skill assumes a reader who has this repo open, and asks for bullets.
   Those two rules only suit `maintain/`. Claude chose this, and the author hasn't confirmed it.

## how done is checked

A fresh session, here, knows nothing except what it's given.

- With only `intro/`, a fresh session says what Hardkopy is, who it's for and who should use
  something else, and gets it right.
- With only `use/` and an empty folder, a fresh session ends up with a working site.
- With only `maintain/` and a new clone, a fresh session changes something in Hardkopy, passes
  the tests, and sees the change in a site.
- Every command, code sample and error message in the docs has been run or seen.
- A fresh session gets samples of the new docs, the current docs,
  [hello-world](/website/example/hello-world/) and
  [island-type-checking.md](/hardkopy/doc/island-type-checking.md), without being told which is
  which. It puts the new docs with the last two.

## traps

- An LLM will call a text readable when a person can't get through it. Claude has no trouble
  with the current docs, and the author finds them very hard to read. So ask a reader what's
  wrong with a text, and not whether it's good.
- The style of the current docs is catching. They're a good source of facts, but text that's
  written with them open comes out like them.
- An LLM makes up opinions that sound good. The philosophy is the author's, so it has to come
  from what they've said. Most of that is in `alternatives.md` and under `doc/ai/temp/shorn/`.
- People turn a text down for its length, without reading it. The author did that to the first
  version of this plan.
- The current docs are wrong in places. Site anatomy says that the menu is the only interactive
  part of kopi.cloud, for example, and that's out of date.
- The kopi repo is private, so the docs can't send a reader there. The kopi.cloud website is
  public.
- Being able to fork Hardkopy is a big reason for installing it from git, and nobody is known to
  have tried it.
- Some mistakes in a site still build, so only the docs can warn about them: a page that isn't
  in the sitemap, a stylesheet that the shell doesn't link to, a type error, a mistyped relative
  link in TSX, and markdown that Hardkopy doesn't support.

## out of scope

- Websites and layout.
- Changes to Hardkopy. If one would make the docs simpler, it goes on the list for the author.
- Teaching TypeScript, npm or Vite.
