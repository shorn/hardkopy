# Alternatives

Why the established ways of building static websites don't fit this project.
They aren't wrong — they serve the web-content culture well — they're not what
this author wants. [Goal](../goal/goal.md) holds what is wanted; this records
what was tried, and why it failed the fit.

This file is the seed of a future article on kopi.cloud, the site Hardkopy was
written for; its content is written with that destination in mind.

Development is a spectrum. At one end, content-dev: writing no code at all,
publishing through a system built for that — a CMS, a site builder. At the
other, app-dev: application engineering — types, builds, IDEs, pipelines.
web-dev sits between: the website culture of frameworks, templates and
conventions. The tools below serve the content-dev end and the web-dev
middle, and serve them well; Hardkopy exists because nothing served the
app-dev end.

## Astro

Tried: kopi.cloud, built with both Astro and Hardkopy and compared.

- a bespoke almost-JSX DSL (`.astro`): frontmatter fence plus a template zone
  with its own directives — skills that transfer nowhere
- typechecking bolted on: a separate checker, a dedicated editor plugin,
  weaker inside templates than real TS
- behaviour summoned by convention: file-based routing, content collections,
  globs — string-keyed magic instead of typed imports you can follow
- the framework owns the build: you configure a black box rather than compose
  functions the compiler checks

## Next.js

Tried: kopi.cloud's previous version, called website-nextjs.

- a server framework in which static output is a constrained afterthought:
  the native mental model is SSR and hydration, and "static export" carries
  caveats
- JS-first: everything hydrates, a runtime ships whether a page needs one or
  not
- the same convention-magic: file-based routing, reserved filenames,
  directives
- massive framework churn: router rewrites and breaking migrations, real
  maintenance for a site that changes rarely
  - the version tried was 9.5, which was current at the time, and Next.js has
    moved a lot since then; that churn is too much maintenance for a simple
    static website
- the build is opaque, and the gravity pulls toward the vendor's hosting

## Why TSX

- I initially dismissed the React framework, long before I started working on
  Hardkopy. At first sight it looked like another DSL of the type I don't like
- the reversal came while searching for a TypeScript equivalent of
  ScalaTags — and that's what TSX is: HTML as typed function calls
- inside out, compiled by the build pipeline into plain typed function calls,
  checked all the way through; the build-is-where-safety-lives instinct,
  satisfied

## Static website builders generally

- built by and for the website culture: quick start, themes, plugins,
  conventions — the values of content production, not application engineering
- convention over code: behaviour follows file placement, frontmatter, string
  keys — coupling the compiler cannot see, failing at render time instead of
  build time
- each tool is a bespoke world: its own template language, config dialect and
  plugin API; knowledge doesn't transfer in, and the app-dev toolchain — TS,
  the IDE, refactoring, build-time failure — is sidelined
- typesafety is a secondary consideration: types are added on, and they don't
  shape the design
- many even sell "no build step" as a headline benefit — backwards for an app
  developer: the build is where safety lives (types, checks, dead-reference
  failure); removing it removes the place mistakes get caught before readers
  see them
- for an app developer the "advanced" escape hatches are the only comfortable
  place to live, and once you live there, the framework is overhead
