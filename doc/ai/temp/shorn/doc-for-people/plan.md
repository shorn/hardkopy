# plan: documentation for people

Hardkopy gets new documentation, written for people and split up by who is reading. It
replaces the current pages. Fixing those won't work, because the trouble is as much in what
they say as in how they say it.

- The author hasn't accepted this plan yet. To do that, they only need to read as far as
  stage 1. The later stages can wait until they come up.
- `/doc/ai/skill/plan-writing/skill.md` says how to act on a plan.

## who is reading, and what they get

- A stranger has never heard of Hardkopy, and gives it about a minute. These pages have to
  sell it, by being clear and honest.
  - Stage 1: the readme and home page, and "Why Hardkopy".
- A user has decided to try it. First they want a site that works, and then help with one
  thing at a time.
  - Stage 2: "Set up a site", and "Install, update and fork".
  - Stage 3: "Work on a site", "Add something interactive", "Put it online", and the
    comments they see in their editor.
- A maintainer wants to change Hardkopy itself. That's the author, or somebody who forked
  it.
  - Stage 4: "Change Hardkopy".

Each page has one of these readers, and leaves out what the other two need. Each stage is
useful without the ones after it.

## what's wrong with the current pages

They were written to keep Claude on track, and it shows.

- They don't answer a reader's questions. The titles are Goal, Model, Rules and Decisions,
  and no page takes anybody from nothing to a working site.
- They use 14,500 words to describe a TypeScript tool, and show one piece of TypeScript.
- They explain Hardkopy's words with more of Hardkopy's words. "Lineage", for example, is
  "a page's pack chain".
- They go over old arguments, such as names that were rejected, and a "v1" that no reader
  has ever seen.

This is how they explain a link to another page:

> broken md page link — while writing: a relative link names the target page's source file
> or directory, which the editor resolves natively (completion, navigation,
> rename-update). At build, the filesystem check fails a dangling path at transform naming
> the `.md` file (dev overlay, like images), and `[prerender]` fails a target no page
> claims ...

This is how the new ones should sound:

> In markdown, link to another page by its folder: `[Pricing](../pricing/)`. If that page
> is moved or deleted, the build stops and tells you which file has the broken link.

## how to keep the slop out

1. Opinions come from the author. An LLM doesn't know why the author cares, so it makes up
   something that sounds good. For a page with opinions in it, the author first answers a
   few questions out loud, and the draft is made from the answers.
2. The writer works from this plan, the code and a running site, and not from the old pages.
   Their style is catching.
3. Code comes first, and then what it does.
4. A Hardkopy word is only used once the reader can see the thing it names. Users need about
   five: sitemap, shell, pack, island and vocabulary.
5. If an error message explains a mistake, the docs don't. Fifteen beginner's mistakes were
   tried for this plan, and five still built without an error. "Work on a site" covers
   those five.
6. Strangers and users get short paragraphs, the way a person would explain it. The
   `doc-writing-style` skill asks for bullets, and assumes a reader who has this repo open.
   That only suits maintainers.
7. Pages are written one at a time. The author edits each one by hand, and the writer notes
   the reason for every edit, for the next page. That's how
   [hello-world](/website/example/hello-world/) was made, and it's the best documentation
   here. [island-type-checking.md](/hardkopy/doc/island-type-checking.md) is the other one
   to match.

## questions for the author

1. Can the old pages leave the website when the new home page goes up, and move to
   `doc/ai/`? Claude suggests yes. They can go on keeping Claude on track there, and the
   website would only ever have pages that you've accepted. It would be nearly empty for a
   while.
2. What can people expect from you if they use Hardkopy? Claude suggests saying it plainly:
   there's no support, and you're free to fork it.
3. Can the pages for users say "your project", and not "consumer-project"? There it can only
   mean the reader's. The docs for maintainers would keep the term.
4. Do you know a developer who would read the home page cold? It's the only real test. You
   know too much about Hardkopy, and Claude isn't a person.

## stage 1: strangers

The home page is short, so it's the cheapest place to get the writing right.

Before either page is drafted, the author answers these. Rambling is fine, and talking beats
typing.

- What was the last straw with Next.js? And with Astro, which is made for sites like yours?
- You dismissed React at first. What changed your mind?
- What would you show another developer first?
- Who shouldn't use Hardkopy?
- What still annoys you about it?

### the readme and home page

They have the same reader with the same question, so they say the same thing.

- What it is, in words the reader already knows: you write a website as a normal TypeScript
  program, and get plain HTML files.
- Who it's for: programmers who have to put up a website, and don't want to learn a web
  framework to do it.
- What it looks like: the page and sitemap from hello-world, and the HTML that comes out.
- Why it's worth a look: the compiler understands the website. Delete a page, and the links
  to it become errors. Show the real error, because that sells it better than a claim.
- What they don't have to put up with: a template language, an editor plugin, a server, or
  JavaScript they didn't ask for.
- The catch: they have to know TypeScript and npm already, there are no themes or plugins,
  one person makes it, and it's the wrong tool for a web app.

It leaves out how Hardkopy works, where the name comes from, and Kopi.

Done when somebody who has never heard of it can read it for a minute, and then say what it
is, who it's for, and why they might not want it.

### Why Hardkopy

This is where the philosophy goes. The reader now wants to know why anybody would make this
when Astro exists. It's in the first person, and sounds like the author.

- How it came about: an app developer needed a website, and tried Next.js, plain TSX and
  Astro.
- What the author believes, and what each belief means for somebody using Hardkopy.
  - A website is a program, so a compiler should check it.
  - Programmers already have good tools. Use those, and invent as little as possible.
  - A page exists because it's in a list that you wrote, and not because a file has the
    right name in the right folder.
  - The build is where mistakes get caught, so "no build step" is nothing to boast about.
  - What comes out is plain files, and you can put them anywhere.
- Why it uses TSX, when the author dismissed React at first. That's the best story in the
  old pages, and it's hidden on the last one.
- What Astro and Next.js are good at, and why they still weren't right.
- Where Hardkopy stops, and why it stays small.

Done when the author would put their name to every sentence.

## stage 2: users who are starting

### Set up a site

- It comes with a new example, the starter, which the reader copies and keeps. That has a
  few pages, some markdown, a stylesheet and a dev server, and its comments say what each
  file is for, as hello-world's do.
  - Adding those things to hello-world took about ten new or changed files. So the starter
    is a folder to copy, and not a list of steps.
- The page goes from an empty folder to the reader's own words in the browser. Then it goes
  through the files, in the order the reader will want to change them.
- It says what looks broken and isn't: the editor shows an error for a new markdown file,
  until `npm run dev` has seen it.

Done when following this page and nothing else, on a machine that has never had Hardkopy on
it, ends with a running site.

### Install, update and fork

For a user who wants to know what they're letting themselves in for, and who comes back when
it's time to update.

- npm gets Hardkopy from GitHub, and compiles it on their machine. What that means for them,
  and what each npm setting allows.
- The lock file keeps them on one commit until they choose to move. How to update, and how
  to stay put.
- Why it isn't on the npm registry: anybody can change Hardkopy, point their project at
  their own copy, and carry on. Nothing has to be published, and nobody has to agree. It's
  also the answer to "what if the author loses interest?".
- It has no version numbers, and that has a cost: after a switch of branch, npm can leave
  the old Hardkopy installed and not say so.
- The errors they'll see, word for word, each with its cause and its fix.
- What the author promises, and doesn't.

Done when every command and error on the page has been seen by running it. That includes
installing from a fork, which is the main point of the page. Nobody is known to have tried
it.

## stage 3: users who are building

### Work on a site

For a user with a site running, who looks up one thing and goes back to work.

- How to add a page, write it in markdown, link to another page, add an image, change how
  the site looks, and show some code. Each one is a few lines of code, and a sentence or
  two.
- When to use `dev`, `preview` and `check`. `dev` shows every edit, `preview` shows the last
  build, and `check` finds type errors, which the build ignores.
- The mistakes that still build: a page that isn't in the sitemap, a stylesheet that the
  shell doesn't link to, a type error, a mistyped relative link in TSX, and markdown that
  Hardkopy doesn't support.
- What else there is, such as redirects, feeds and a not-found page: a line each, and where
  to read more.

Done when a user can do all of this without opening Hardkopy's source.

### Add something interactive

For a user who wants a button on one page to do something.

- One small example, a counter, in its three parts: where it goes on the page, the function
  that runs in the browser, and the pack that joins them.
- The same thing in React, and what it takes to use another framework.
- No other page loads any of it.
- What nothing checks: the data that the page passes to the function.

Done when a user can get a counter working on a page of their own.

### Put it online

For a user whose site works on their own machine.

- The build makes a folder of files. A host has to do four things with it: return the home
  page for `/`, return `help.html` for `/help`, send each file as the right type, and return
  the not-found page for anything else.
- GitHub Pages does all four with no changes, and there's a workflow to copy. One case
  hasn't been tried there: a page that has other pages under it.
- S3 and CloudFront are the example of a host that needs some help.
- What changes for a site in a folder of its domain, as a repo's site on GitHub Pages is.

Done when somebody with a GitHub repo can put a site online from this page alone.

### the comments in the editor

There's no API reference. A user hovers over an option and reads its comment, so those
comments are documentation for users. Today they're written for maintainers, and send the
reader to files such as `rules.md`.

- Each comment says what the option does and what happens without it, and gives an example
  when the value isn't obvious.

Done when a user can fill in the options of `build()` by hovering over them.

## stage 4: maintainers

### Change Hardkopy

One document in the repo, and not on the website. The reader has cloned or forked Hardkopy
to change something. It also has to work for the author after some months away.

- How to get it running, test it, and try a change in a real site before pushing it.
- What happens during a build, told once from start to finish, with the file that does each
  step. That's the map of the code.
- What has to stay true, and why. Only what somebody could break without a test failing.
- What looks wrong and isn't: ideas that were rejected, and that somebody would try again.
- How Hardkopy's own repo uses npm, and why.

The guides in `hardkopy/doc/code/` are mostly instructions for Claude, so they go with the
other instructions for Claude. One of them, `codebase-shared-model.md`, has passages that
seem to come from a game project.

Done when somebody who has never seen the code can clone it, change an error message, and
see their change in a site, with only this document.

## out of scope

- How the website looks and works.
- New features in Hardkopy.
- Teaching TypeScript, npm or Vite.

## traps

- The old pages can be wrong as well as hard to read, so check a fact before using it. Site
  anatomy, for example, says that the menu is the only interactive part of kopi.cloud, and
  that's out of date.
- The kopi repo is private, so nothing public can send a reader there.
  `hardkopy/doc/todo.md` and `island-type-checking.md` do that today. The kopi.cloud website
  is fine to link to.
- Error messages and code comments name the old pages, such as `goal.md`, and nothing
  reports it when one of those names goes stale.

This plan covers note-1 and note-6 in [the review notes](../doc-site-review/notes.md).
