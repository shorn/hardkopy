# Prompt for hello-world

Start from the existing example and keep its wording, because some of it was written
by hand. Only change what this prompt, or a change in Hardkopy, makes wrong.

When the author changes the example by hand, work out why, and add the reason to this
prompt.

## first-contact

Hello-world is one page that says hello world. It is the first Hardkopy code that
the reader ever sees.

- The reader is an app-dev who hasn't decided to use Hardkopy. They don't know what
  a sitemap or a shell is, and we can't expect them to have read anything first.
- So the example explains what each part is, why it's there, and what Hardkopy uses
  tools like npm and `tsc` for. It doesn't explain the tools themselves.

## comments-are-the-docs

The comments in the files do the explaining. They are written to the newcomer, and
say why a thing exists, what it is for, and how Hardkopy uses the tool behind it.

- The reader has just opened a file, and wants to know what it is. So a comment first
  says what this file or line does. It doesn't start with how Hardkopy is designed,
  or with what consumer-projects do in general, because the reader isn't asking about
  those yet.
- A comment that names a tool first says why the tool is there at all. Otherwise the
  reader is left asking that, and doesn't take in the rest.
- When something is a deliberate choice, the comment says so, and gives the real
  reason in a few words. Otherwise the reader takes it for something unfinished.
- Our normal comments are for people who maintain the code, so they leave out what
  the code already shows. That rule doesn't apply here.
- Each comment answers something that the newcomer would wonder about. A comment
  that is only there because every file has one is slop, and it teaches them to skip
  the rest.

## terms

- A consumer-project is a project that depends on the Hardkopy package, such as this
  example.
- The site is what a consumer-project builds: its pages, and the shell around them.
  Don't call the consumer-project a "site" or a "consumer-site". The scripts, the
  dependencies and the folder are the project's, so a comment that calls it a site
  says something false.
- The sitemap is `src/sitemap.tsx`. Its comment says that it isn't the `sitemap.xml`
  that search engines read, because that is what a newcomer will take it for.
- The build output is the HTML that Hardkopy writes to `out/site/`.
- The example's readme says what "consumer-project" and "build output" mean where it
  first uses them, because a newcomer doesn't know them.
- Don't call the build output the "output format", because a newcomer would ask what
  format that is. Don't call it the "finished website" either, because it only
  becomes a website when somebody hosts it.

## not-a-tour

It explains what is in front of the reader, and stops. They can't take in the rest
of Hardkopy yet, and the other examples are there for that. It doesn't mention what
was left out either, because that raises questions the reader didn't have.

The exception is a question that a comment raises itself: the comment answers it in a
few words, and stops. For example, saying that no React is in the build output makes
an app-dev wonder whether they can ever use it in the browser. So the comment also
says that they can opt in to it, or to any other framework.

The example is only ever built and opened on the reader's own machine, and never
deployed. So it has no reason to explain URLs or hosting.

## not-a-template

It isn't a starting point for a real consumer-project. What helps somebody build one
gets in the way of somebody who is still finding out what Hardkopy is.

The shell, which is the HTML around the page, is written inside the sitemap file. A
shell in a file of its own is for a site whose pages share it, and that belongs in the
starter example. This is a deliberate exception to the
[rule](../../doc/src/page/design/rules/rules.md) that a sitemap imports its functions
and doesn't define them.

## no-generated-files

It only has what a person writes, so its lock file isn't committed. A fresh install
then gets the newest Hardkopy. If a change to Hardkopy breaks the example, that is a
bug we want to see, and a lock file would hide it.

## not-a-trick

It doesn't show how little you can get away with. Even the simplest consumer-project
has some ceremony, because Hardkopy is a tool for app-devs. Hiding that would give
the reader the wrong idea of how one is put together.

## not-an-argument

It doesn't sell Hardkopy, or defend the ceremony. It shows what a consumer-project
looks like, and an app-dev can make up their own mind from that.

## Appendix: mistakes already made

Each mistake links to the point it missed.

- Comments that assume the reader knows what Hardkopy uses npm and `tsc` for:
  [first-contact](#first-contact)
- A plan to put a header comment on every file:
  [comments-are-the-docs](#comments-are-the-docs)
- A comment in `script/build.ts` that opened with "Hardkopy has no command of its
  own", and never said what the file does:
  [comments-are-the-docs](#comments-are-the-docs)
- A comment on the page's TSX that opened with "This is a React component", and never
  said that React is only there to turn TSX into HTML:
  [comments-are-the-docs](#comments-are-the-docs)
- "`hardkopy` comes from GitHub, because it isn't in the npm registry", which sounds
  like nobody has got round to publishing it:
  [comments-are-the-docs](#comments-are-the-docs)
- The project called a "consumer-site": [terms](#terms)
- A comment about packs, which this example doesn't have: [not-a-tour](#not-a-tour)
- A dev server, a preview and shared settings files:
  [not-a-template](#not-a-template)
- The shell in a file of its own: [not-a-template](#not-a-template)
- A committed lock file: [no-generated-files](#no-generated-files)
- The page declared inside the sitemap file: [not-a-trick](#not-a-trick)
- A sentence in the readme that defends the ceremony:
  [not-an-argument](#not-an-argument)
