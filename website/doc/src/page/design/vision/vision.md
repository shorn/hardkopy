# Vision

Aspirations that inform the design without driving it. Commitments live in
[Goal](../goal/goal.md); nothing gets built because it appears here.

- some articles will carry DOI references
- PDF generation from articles, for essay-publishing venues (Zenodo; arXiv
  does not accept essays)
  - implies a second compose target beside the website: the same article
    source producing a print artefact
  - eventually part of per-article asset processing: PDF or a zip (perhaps
    just the article's `.md`), so publishing to Zenodo is a few clicks —
    upload, copy-paste — maybe one day automated, if the target allows
- the point of both: an archived, DOI'd artefact outlives the site — the
  essays keep providing value to everyone long after kopi or the articles
  site stops being maintained
- Hardkopy builds the Kopi product site now (the website-nextjs port) —
  the "one merged website" fork resolved: the articles live as its blog
  section, and sections needed nothing beyond imported page tables
  ([Decisions](../decisions/decisions.md) records the two-level call)
- still open: some very high-level support for linked/related Hardkopy
  sites
- hybrid authoring tech between pure TSX and pure prose — a writing-posture
  option beyond markdown
- per-article md-vocabulary: an article declaring its own construct →
  component mappings — the consumer-project's md-vocabulary declaration gaining
  a per-page counterpart, as bundles already have
- an article about Hardkopy itself: why it exists in preference to Next.js,
  Astro and the rest
  - [Alternatives](../alternatives/alternatives.md) is its seed — content written
    article-ward, graduating into the site's blog eventually
- parameterised markdown: prose with typed holes filled from dev mode —
  attempted and abandoned
  - abandoned because nothing needed it, and because the mechanism was a
    bodgy hack: based on no language or principle, so no intuition could be
    built about what would or would not work
  - the condemning anecdote: wrapping a param in simple bold —
    `**${paramName}**` — didn't work with how the typed-holes mechanism
    operated; easily bodged by an LLM, but needing the bodge exposed how
    bad the design and implementation were
  - if it returns, it must be consistent with the overall approach —
    grounded in a real language or principle, so intuition transfers
- turning what the build knows about a site into a manifest and assets that ship
  with it, plus a few simple helpers, so that a site can do things like
  client-side search
