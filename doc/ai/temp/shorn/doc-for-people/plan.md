# plan: Hardkopy's docs

New docs for people, as plain Markdown files. They get turned into websites and other things
later, so none of this is about layout. The current pages were written for Claude, and stay as
they are for now.

Each folder is for one kind of reader.

`doc/intro/` is for somebody who has never heard of Hardkopy, and sells it to them.

- `home.md`: what it is, who it's for, and why they'd want it.
- `example.md`: hello-world, the HTML it makes, and the error you get when you delete a page
  that something links to.
- `why.md`: the author's philosophy, written from the author talking about it.
- `alternative.md`: when Astro or Next.js is the better choice, and what Hardkopy doesn't have.

`doc/use/` is for somebody building a site with it.

- `set-up.md`: a walkthrough from an empty folder to a running site.
- `develop/`: a short file for each job, such as adding a page, writing in markdown, links,
  images, styles and interactive parts.
- `dependency/`: installing Hardkopy from git, updating it, using a fork, and what the npm
  settings are for.
- `publish/`: what a host has to do, with GitHub Pages and S3 as examples.

`doc/maintain/` is for somebody working on Hardkopy itself.

- `set-up.md`: clone it, test it, and try a change in a real site.
- `how-it-works.md`: what happens in a build, and which file does each part.
- `must-not-break.md`: rules that a change can break without a test failing, and the reason for
  each.
- `already-tried.md`: ideas that were dropped, so nobody repeats them.

## how it gets done

An LLM can't write something and judge whether it's readable at the same time. So each folder
goes through separate passes, starting with `intro/`.

1. Content. Everything useful goes down as rough notes, from the code, the current pages and the
   author. The only questions are what's wrong and what's missing. Every command and error is
   seen by running it.
2. Reading. A separate session, which hasn't seen any of the writing, reads it as the folder's
   reader. It says where it got lost or bored, and changes nothing.
3. Rewriting. The structure comes first and the sentences after that, because polishing a
   sentence that gets cut is a waste. The writer works from the notes and from what the reader
   said. They don't open the current pages, because the style of those would come back.

Passes 2 and 3 repeat until the reader has nothing left to say, and then the author reads it.
What the author changes becomes a rule for the next folder.

The author isn't sure yet about passes 2 and 3. `intro/` is small, so it's a cheap place to find
out whether they work.

## home.md

This is the content of the landing page, and of the readme. Where the layout matters, a note to
the author says so, such as "show the code beside the HTML it makes".

The reader is a TypeScript programmer who followed a link. The content has to cover:

1. What Hardkopy is: you write a website as a normal TypeScript program, and it turns that into
   plain HTML files. It's for programmers who need a website, and don't want to learn a web
   framework to get one.
2. The code: a page and the sitemap from hello-world, and the HTML that comes out.
3. Why they'd want it: delete a page, and the compiler points at the links to it. Their website
   gets checked like the rest of their code. This is what sells Hardkopy.
4. What they won't have to deal with: a template language, an editor plugin, a server, or
   JavaScript they didn't ask for.
5. The catch: they need to know TypeScript and npm already, there are no themes, one person makes
   it, and it's the wrong tool for a web app.
6. Where to go next: trying hello-world, which takes about a minute.

It leaves out how Hardkopy works inside, the pun in the name, and Kopi.

It's done when a programmer who has never heard of Hardkopy can read it once, and say what it is
and why they would or wouldn't use it.
