# Prompt: design how Hardkopy separates build code and browser code

A website that's built with Hardkopy can have islands. An island is a part of a page that runs
JavaScript in the reader's browser, such as a menu. The code that a site has to write for one today is
hard to follow: you can't tell which code runs in the build and which in the browser, or when. There's a
second problem beside it: for a file in `public/`, the code has to type the address that the file will have
on the finished site, and in browser code nothing checks that address.

Propose a design for Hardkopy that fixes both. Follow `/doc/ai/skill/approach-finding/skill.md`, and
`/doc/ai/skill/llm-chat-style/skill.md` when you write to me. Don't change Hardkopy or the site's code.
Throwaway experiments outside the repo are fine.

## The sketches

Before anybody designed anything, an LLM and I worked out how I'd like a site's code to read. We did it
by writing that code for the documentation site, as if Hardkopy could already do what the code asks for.
Those files are what I call the sketches.

- They're real `.ts` and `.tsx` files, and they look finished. But they import parts of Hardkopy that
  don't exist, such as `hardkopy/browser/island-starter`. So the documentation site doesn't build on the
  branch `build-and-browser`, and that's expected.
- They were only written to be read. How hard something is to build was left out on purpose, and that's
  what your design is for.
- They show what I'm hoping for. They aren't a specification, and "What's decided" below says how far
  they bind you.
- They're in `website/doc/src/`:
  - `menu/` has the site's menu, which slides in on a phone. Start with this one, because it's small and
    it's something that I really want.
  - `search/` has a search box. `full-search-index.ts` is an optional extra, for a script that downloads
    something later.
  - `page/example/hydration/` and `page/example/enhancement/` have the same picture viewer twice, in React
    and in plain JavaScript. Both use `page/example/pictures.ts`.
  - `component/HydratedIsland.tsx` is an example of a shortcut that's built on the rest. Whoever uses it
    has to add the `<PageScript>`, which is explained below.
- `page/example/bundle.ts`, and `LoadedFiles` in `page/example/index.tsx`, aren't sketches. That's how an
  island is written today.
- The sketches import `routeTo` from `hardkopy/anywhere/route`, and today it's in
  `hardkopy/build-library/route`. The new name only says that it would work in browser code too.

This is the menu's island, from `menu/Menu.tsx`:

```tsx
<Island startedBy={islandStarter} on="pageScriptStart" runInBrowser={setUpMenu}>
  <div className="menu-links">…</div>
</Island>
<PageScript src={islandStarter} />
```

- The build renders what's inside the tags, and every reader gets that.
- `<PageScript>` puts a small script on the page, the starter. The starter downloads the file that has
  `setUpMenu` in it, and calls the function.

## What to read

Everything is in this directory, unless it says otherwise.

1. [approach-prompt.md](./approach-prompt.md) has the problems that started this.
2. [principles.md](./principles.md) says what I want, and what's out of scope.
3. The sketches, which the section above describes.
4. [solution-notes.md](./solution-notes.md) has what an earlier session found out about building it.
   Check a finding before you rely on it.
5. [error-message-sketch.md](./error-message-sketch.md) has examples of error messages, and is optional.

## Asking about something

- Ask me about anything that's a decision, or about what I want.
- The session that wrote these notes can answer questions about facts, such as what was tried, or why
  something was dropped. If I've given you its id, you can send it a message.
  - Read the notes first, and only ask it what they don't say.
  - Don't ask it what I want, and don't take its opinion for mine.
  - Write what you learn into solution-notes.md, because the notes should have said it.

## What's decided

I've settled these, so don't reopen them. If one of them turns out to be impossible or very expensive,
show me why.

- The numbered principles, and what's out of scope, in principles.md.
- Code imports a file from `public/`, as in `import kopi from '#public/kopi.svg'`, and gets its address
  from the import. Nobody types the address.
- A page without an island has no JavaScript, and Hardkopy never adds a script by itself. A site with an
  island on one page only has JavaScript on that page.
- What's inside an island is what everybody gets, also without JavaScript. The browser can make something
  else of it.
- An island doesn't have to be React. With React, a site can choose to hydrate the HTML or to replace it.
- An island can start when it becomes visible, and Hardkopy has that built in. A site can add an event of
  its own.
- A script can download data or more code later, when it's needed.
- If the design has an event for when the page's script starts, it's called `pageScriptStart`.

Everything else in the sketches only shows what I'm after: names, props, files and messages, and also
`<Island>`, `<PageScript>` and the starter themselves. If something else is simpler or better, propose it,
and show me how the site's code would read then.

## What I'd also like, if it fits

I'd like build code and browser code to be type-checked separately. One `tsconfig.json` covers a whole site
today, so using `document` in a page is no type error, and neither is using Node in an island.

- Look at this early, because it may decide how an island has to work. A page imports the function that it
  gives to an island, as in `import { setUpMenu } from './set-up-menu.ts'`. That's how the page names its
  browser code, and it's also why tsc checks the browser code along with the page.
- So find out what separate checks would need from the islands before you choose a design. If two designs
  are about as good, take the one that allows this.
- Don't let it take over. If it would make a site's code harder to read, or make the design much bigger,
  leave it out. Then tell me what it would take, and whether your design makes it harder to add later.
  That's a good answer too.
- A simple site still only needs one `tsconfig.json`.
- The same goes for a page or an island with dependencies of its own. The site's code should decide what an
  island uses, and not Hardkopy.
  - There's a symptom of this going wrong today: a site can't use React 18 on one page and React 19 on
    another. [bug.md](../doc-intro/bug.md) says why. Hardkopy sends every import of React to the site's own
    copy, only to help somebody who works on Hardkopy itself.
  - I don't need two versions of React. But two pages that have nothing to do with each other shouldn't be
    able to break each other, so this points at something deeper. Tell me what you think that is, and
    whether your design still has it.
- solution-notes.md has what was found out about it.

## What I want back

- One design, short enough to read in one sitting, in a file in this directory. No plan of steps yet.
- For each problem in approach-prompt.md, what's true about it with this design.
- For each place where the site's code would differ from the sketches, what it looks like, and why.
- What a developer would see in the editor, and what stops the build. Say so where a mistake gets
  through both.
- What happens to everything that uses today's islands: the doc site, Hardkopy's own fixtures, and
  kopi.cloud, which is in the kopi repo under `website/kopi.cloud/`. That one uses an older Hardkopy, where
  a bundle is still called a pack. Say whether the old way goes, and what that costs.
- How `routeTo` works in each kind of code: code that only runs in the build, a component that runs in both
  the build and the browser, and a function that only runs in the browser.
  - `routeTo` turns a page that the code imports into the page's address. Today it only works while the
    build renders a page. In a browser it fails, and nothing says so before that.
  - I'd like it to work in all three, and give the same address. `PictureViewer.tsx` in the sketches is
    the second kind.
  - Importing a page to get its address mustn't send the whole page to the browser.
- How markdown names a file in `public/`, because markdown has no imports.
- What you tried and saw work, apart from what you only believe.
- The decisions that are mine to make, with your recommendation.

## What could sink it

What's been tried so far doesn't settle these, so find out about them before you build a design on them.
solution-notes.md says what was tried.

- Whether Vite can give each island's function a file of its own that a script downloads later, in a
  build and in dev. It only worked with esbuild, and with stand-ins for Hardkopy.
- What separate type checks would need from the islands, as the section above says. This one can't sink the
  design, but it can change it.
- Whether IDEA copes with an import such as `#public/kopi.svg`, and where Ctrl+click leads. You can't run
  IDEA, so push something small for me to open to a branch of its own, and tell me what to look for.

## Out of scope

- Building it.
- A search of the full text. It's only in the sketch as an example of a script that downloads something
  later.
- Diagrams.
- A bigger example site, between hello-world and the doc site.
- A step after the build that opens each page as a browser would, to find scripts that crash.
