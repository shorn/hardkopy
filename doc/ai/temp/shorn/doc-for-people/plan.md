# plan: Hardkopy's docs

A few docs that a person would want to read replace the current pages, which were written for
Claude. Each doc is for one kind of reader. What a doc says is agreed before it's written, one
step at a time.

## the steps

1. Home page and readme, for somebody who has never heard of Hardkopy. It has a minute to sell
   it. It's first because it's short, so it's the cheapest place to find out how these docs
   should read.
2. Set up a site, for somebody who has decided to try it. A walkthrough from nothing to a
   running site, with a starter project to copy, because hello-world is too small to build on.
3. Install, update and fork, for the same person. Why Hardkopy comes from GitHub and not from
   npm, what the npm settings are for, and how to move to a newer commit or their own copy.
4. Work on a site, for somebody who has one running. How to add a page, link to it, add images
   and styles, make something interactive, and put the site online.
5. Why Hardkopy, for somebody who's interested and asks "why not Astro?". It's the author's
   philosophy, written from the author talking about it.
6. Work on Hardkopy, for somebody who wants to change it. How to run it, test it and find
   their way around the code. It stays in the repo, away from the others.

Each doc starts from what its reader needs, and not from the old pages. The author edits it by
hand, and what they change becomes the rule for the next one.

## step 1 in detail

The reader is a TypeScript programmer who followed a link. This is what they get, in order.

- 1.1 It opens by saying what Hardkopy is: you write a website as a normal TypeScript program,
  and it turns that into plain HTML files. It's for programmers who need a website, and don't
  want to learn a web framework to get one.
- 1.2 Then it shows the code: the page and sitemap from hello-world, and the HTML that comes
  out. That's about twenty lines, and tells a programmer more than a description would.
- 1.3 Then it shows why they'd want it. Delete a page, and the compiler points at the links to
  it. The home page shows the real error. This is what sells Hardkopy: their website gets
  checked like the rest of their code.
- 1.4 It says what they won't have to deal with: a template language, an editor plugin, a
  server, or JavaScript they didn't ask for.
- 1.5 It's honest about the catch: they need to know TypeScript and npm already, there are no
  themes, one person makes it, and it's the wrong tool for a web app.
- 1.6 It ends by sending them to hello-world, which takes about a minute to build.

It leaves out how Hardkopy works inside, the pun in the name, and Kopi. The readme gets the same
text.

It's done when a programmer who has never heard of Hardkopy can read it once, and say what it is
and why they would or wouldn't use it.
