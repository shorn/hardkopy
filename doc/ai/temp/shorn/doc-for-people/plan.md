# plan: documentation for people

Hardkopy's current docs were written for Claude. These are new ones, for people.

- The author says when to start, and isn't around after that. What only they can answer goes in
  one short list, which they get at the end.
- `/doc/ai/skill/plan-writing/skill.md` says how to act on a plan.

## the goal

Three sets of docs, as plain Markdown under `doc/`. Which files there are is up to the session
that writes them.

- `intro/` sells Hardkopy, honestly, to somebody who has never heard of it. It has the content
  of a landing page, and the philosophy: why Hardkopy exists, and why it's the way it is.
  Afterwards, they can say what it is, and why they would or wouldn't use it.
- `use/` is for somebody building a site. Afterwards, they can set one up, work on it, put it
  online, and install, update or fork Hardkopy through git, all without reading its source.
- `maintain/` is for somebody changing Hardkopy: the author after some months away, or somebody
  who forked it. Afterwards, they can find the code they need, change it without breaking
  anything, and see the change in a real site.

## decisions

1. Quality matters most. A doc is as long as it has to be, and no longer. Longer is worse, and
   so is compressed. To shorten a doc, take points out, and don't squeeze words out of the
   points that stay.
2. Only the content matters for now. It gets turned into websites and other things later. If it
   needs a certain layout, a note to the author says so.
3. All the content comes out first, however long or badly written. An LLM can't write something
   and judge whether it's readable at the same time, so that's judged later, by something that
   didn't write it. The passes after the first are up to the session.
4. Sub-agents are fine, and so are as many rounds as it takes. Cost is no reason to stop.
5. The current docs stay as they are.
6. `doc-writing-style` asks for bullets, and assumes a reader who has this repo open. Those two
   rules only suit `maintain/`. Claude chose this, and the author hasn't confirmed it.

## how done is checked

A fresh session knows nothing except what it's given.

- With only `intro/`, it can say what Hardkopy is and who shouldn't use it, and gets it right.
- With only `use/` and an empty folder, it ends up with a working site.
- With only `maintain/` and a new clone, it changes Hardkopy, passes the tests, and sees the
  change in a site.
- Shown unlabelled samples, it groups the new docs with
  [hello-world](/website/example/hello-world/) and
  [island-type-checking.md](/hardkopy/doc/island-type-checking.md), and not with the current
  docs.
- Every command, code sample and error message has been run or seen.
- No point can be taken out without failing one of these.

## traps

- When an LLM doesn't know something, it writes words that sound plausible, and takes that for
  progress. Only a check that passes is progress. If you don't know something, find out from the
  code or by running it. If that doesn't answer it, leave it out, and put it on the author's list.
  - The philosophy is where this is most likely to happen, because it's the author's. What
    they've said is mostly in `alternatives.md` and under `doc/ai/temp/shorn/`.
- Claude finds the current docs readable, and the author finds them very hard to read. So ask a
  reader what's wrong with a text, and not whether it's good.
- The current docs are a source of facts, but their style is catching, and some are out of date.
- The kopi repo is private, so the docs can't send a reader there.
- Forking is a big reason for installing from git, and nobody is known to have tried it.
- These mistakes still build, so only the docs can warn about them: a page that isn't in the
  sitemap, a stylesheet that the shell doesn't link to, a type error, a mistyped relative link in
  TSX, and markdown that Hardkopy doesn't support.

## out of scope

- Websites, layout, and changes to Hardkopy.
- Teaching TypeScript, npm or Vite.
