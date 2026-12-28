# Prompt: design how Hardkopy separates build code and browser code

Propose a design for Hardkopy that makes site code like the sketches on the branch `build-and-browser`
work. Follow `/doc/ai/skill/approach-finding/skill.md`, and `/doc/ai/skill/llm-chat-style/skill.md` when
you write to me. Don't change Hardkopy or the sketches. Throwaway experiments outside the repo are fine.

## What to read

Everything is in this directory, unless it says otherwise.

1. [approach-prompt.md](./approach-prompt.md) has the problems that started this.
2. [principles.md](./principles.md) says what I want, and what's out of scope.
3. The sketches show how a site's code should read. principles.md says where they are.
4. [solution-notes.md](./solution-notes.md) has what an earlier session found out about building it.
   Check a finding before you rely on it.
5. [error-message-sketch.md](./error-message-sketch.md) is optional.

## What's decided

- "How the work goes" in principles.md says what's decided. I've settled those things, so don't reopen
  them. If one of them turns out to be impossible or very expensive, show me why.
- Everything else is a sketch of intent, also when it looks like finished code: names, props, files and
  messages. If something else is simpler or better, propose it, and show me how the site's code would
  read then.

## What I want back

- One design, short enough to read in one sitting, in a file in this directory. No plan of steps yet.
- For each problem in approach-prompt.md, what's true about it with this design.
- For each place where the site's code would differ from the sketches, what it looks like, and why.
- What a developer would see in the editor, and what stops the build. Say so where a mistake gets
  through both.
- What happens to the sites and tests that use today's islands and `bundle.ts`: kopi.cloud, the doc site,
  hello-world, and Hardkopy's own fixtures. Say whether the old way goes, and what that costs.
- What you tried and saw work, apart from what you only believe.
- The decisions that are mine to make, with your recommendation.

## What could sink it

Nobody has tried these, so find out about them before you build a design on them.

- Whether Vite can give each island's function a file of its own that a script downloads later, in a
  build and in dev. It was only tried with esbuild, and with stand-ins for Hardkopy.
- Whether the build can check a page and its browser code separately. A page imports the function that it
  gives to an island, so tsc checks the browser code along with the page.
- Whether IDEA copes with an import such as `#public/kopi.svg`, and where Ctrl+click leads. You can't run
  IDEA, so give me something small to open, and tell me what to look for.

## Out of scope

- Building it.
- Search of the full text, beyond a script being able to download data or code later.
- Diagrams, the starter example, and a build step that loads the pages.
