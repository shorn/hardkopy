# Goal

- Hardkopy is machinery that builds a static website
  - it was written to build kopi.cloud, the Kopi product website —
    marketing pages plus its help and blog articles
- it builds one kind of website: static, every page complete as plain HTML,
  self-contained, with clean URLs
  - [Website lifecycle](../website-lifecycle/website-lifecycle.md) lists those traits, and
    says how a site's source becomes a website and which part of that
    Hardkopy does
- for publishing websites: landing pages, documentation, articles, marketing
  sites — the things app-devs have to build but aren't paid to
  - assumes you already live in the JavaScript/TypeScript ecosystem; aimed at
    app-devs, not content authors or web-dev framework users
  - does nothing to soften the ecosystem for newcomers
- deliberately nothing else: it doesn't compete with application frameworks,
  and the more app-like a site gets, the less it fits

## Why it exists

The developer experience this project wants does not exist off the shelf.
Three earlier attempts at the same site established that:

- website-nextjs: failed for many reasons, developer experience among them
- pure TSX: the right toolchain for building, but no comfortable way to just
  write — and every piece of external content must be hand-ported into TSX
- Astro: the same site built head-to-head against this codebase; the
  comparison favoured this approach — why, per framework:
  [Alternatives](../alternatives/alternatives.md)

Pure TSX came closest, lacking only a writing mode. The current design is that
attempt with the writing mode added.

## The two authoring modes

- dev mode: producing the website
  - TSX as typed function-composition: typesafety, composition, full control
    - TSX is essential, and is not the DSL it appears to be: it's inside
      out — the build pipeline compiles it to plain typed function calls,
      checked all the way through; HTML as typed function calls, as ScalaTags
      does it in Scala
    - the same shape exists elsewhere — ScalaTags in Scala — but this project
      is all-in on TypeScript
  - the toolchain of an app-dev, not a web-content framework
  - reuse the app-dev ecosystem's machinery — compiler, linter, bundler —
    rather than inventing Hardkopy-specific rules and enforcement; Hardkopy
    is glue between proven tools, not a new law
  - React is incidental plumbing, not a commitment: here it does nothing but
    execute TSX into HTML, and anything that can do that fills the slot
- write mode: producing content
  - stepped into from dev mode; while in it, only the content matters
  - markdown, for this author: comfortable, LLM-native for workshopping,
    quick for simple publishing
    - also the arrival format: LLMs emit it, and content in other systems
      extracts to it 
    - so external content imports directly, or workshops further, with no
      porting step
    - `.md` files are pure CommonMark: no frontmatter, no holes, no house
      syntax — the file means the same thing in any renderer
  - logically pluggable per author; built single, since there is one author

## A consumer-project's own checks

- A consumer-project is a project that depends on Hardkopy
  ([Model](../model/model.md)).
- The type checker is the first check on a consumer-project's code. Eslint is
  the second: it enforces whatever a consumer-project decides to allow or
  forbid in its own repo.
- A consumer-project sets those checks up by writing ordinary eslint rules in its
  `eslint.config.js`. Hardkopy adds no config format or rule language of its
  own.
- This is the choice Hardkopy makes everywhere: use the tools the ecosystem
  already has. A Hardkopy-specific mechanism would be one more thing to
  learn, and editors and other tools would not understand it.
- Those two can't see a finished page. A mistake that only shows there, such as an image
  without an `alt`, takes a check of the page: an ordinary function, which the site lists
  in its sitemap ([Transforms and checks](../transform/transform.md)).

## What Hardkopy doesn't check

- Hardkopy checks how the parts of a site fit together, because only Hardkopy knows all of
  them. For example, that a link leads to a page, that an image is published, and that an
  island has its code.
- It isn't an HTML validator, and it won't become one. Whether a `<div>` can be in a `<ul>`
  is a fact about HTML, and has nothing to do with Hardkopy. The same goes for
  accessibility, spelling, and how big a page is.
  - There are good tools for those already, such as
    [html-validate](https://html-validate.org). If Hardkopy did their job, it would only be
    a worse copy of them, for every site to install and for Hardkopy to maintain.
- A consumer-project runs such a tool itself, as a step after the build. It can look at
  `out/site/`, or at what's left after the project's own deploy step has changed that. The
  project decides, because only it knows what it changes.
  - This documentation is an example. Its `npm run build` ends with html-validate:
    [package.json](https://github.com/shorn/hardkopy/blob/main/website/doc/package.json).
- The cost is accepted: such a tool names a finished page, and not the source file that a
  mistake came from. Its reader has to work that out.
- A few mistakes don't reach such a tool. Hardkopy writes each page as a browser would read
  it, and a browser repairs some HTML: it ends a `<p>` where a `<div>` starts, takes a link
  out of another link, and drops a `<tr>` that isn't in a table. In `out/site/` that's
  already done, so the HTML is valid, and isn't quite what the author wrote.
- So before a check is added to Hardkopy, ask what it's about. If it's about how this site
  fits together, it can belong in Hardkopy. If it would be just as true of any other HTML,
  whoever made it, it belongs in the consumer-project.
  - A duplicate id is the exception. Hardkopy has to know every id anyway, to check a link
    to `#setup`, and with two of them it can't say where the link leads.

## References

- a reference is never a bare string: wherever authoring happens, referring
  to a route or an asset completes, navigates and validates in the IDE, and
  is checked again by the build
- each authoring language gets this through its native resolver
  - TS: the type system — prepare writes sidecars so the checker sees non-TS
    things
    - e.g. every `.md` gets a generated `.d.md.ts` sidecar, in a gitignored
      mirror overlaid via tsconfig `rootDirs` — a typo'd `.md` import fails
      typecheck, and the IDE navigates from `intro()` to `intro.md`
  - markdown: the filesystem — markdown tooling resolves real relative paths,
    so prepare materialises files where refs point
    - e.g. an image ref points at the image file beside the prose; the build
      rewrites it to the published URL, and a dangling ref fails the build
    - e.g. a link to another route points at that route's source file; the
      build maps source file → route URL via the sitemap, and a non-route
      target fails the build
- always the native resolver, never a plugin: a design whose references need
  a dedicated IDE plugin is wrong — that failure is Astro's
  ([Alternatives](../alternatives/alternatives.md))
- the failure contract is uniform: a dangling reference is visible while
  writing and fatal at build

## Client side

- every page is complete before any JavaScript runs; client code only enhances
- two kinds of dynamism
  - site: chrome like the menu; preferably tiny, usually not framework-sized
  - per-article: widgets inside an article (the suite's island fixtures
    prove the shape; kopi.cloud ships none today)
- client tech is choosable per article: preact, solid, react, none
  - choices co-exist: site chrome and each article's choice load independently

## Assets

- every asset reference is typed and build-checked: a missing asset fails the
  build
- a site-wide pipeline for shared assets; potentially optional per-route
  pipelines under the same guarantees
- growth path
  - today: binaries kept outside git in the consumer-project's asset store, such
    as fonts and screenshots, are mirrored into `out/asset-root/`, where any ref — css
    `url()`, TSX import, md `![]()` — reaches them checked
  - later: committed sources transformed at build (`.puml` diagrams to
    images) landing in the same `out/asset-root/` tree — the anticipated
    per-route case

The structural model serving these goals: [Model](../model/model.md).
