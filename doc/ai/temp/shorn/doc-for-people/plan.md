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

- One file at a time, and `intro/` first. What a file says is agreed before it's written.
- A file starts from what its reader needs, and not from the current pages.
- The author edits it by hand, and those edits become the rules for the next one.
- Every command and error is seen by running it before it's written down.

## home.md

This is the content of the landing page, and of the readme. Where the layout matters, a note to
the author says so, such as "show the code beside the HTML it makes".

The reader is a TypeScript programmer who followed a link. In order, they get:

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
