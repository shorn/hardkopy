Notes from reviewing the documentation site that Claude built on the branch
`claude/zealous-galileo-5unwrp` of the old repo, github.com/shorn/hardkopi. A
later session fixes them, and `/doc/ai/skill/plan-writing/skill.md` says how to
act on them.

# note-1: the documentation site's readme doesn't explain `dev` and `preview`

`website/doc/readme.md` doesn't say what the two scripts are for. The author
edited a page while running `preview`, and expected to see the change. The
readme should make clear that `dev` shows edits live and `preview` shows the
site as last built.

# note-3: let a site run its own function over its markdown

A site gives Hardkopy a function, and Hardkopy runs it over the site's markdown
during the build. For example, this site's function would wrap the first
"Hardkopy" on a page in `<b class="product">`, so that CSS can make the product
name stand out and look printed. The `.md` file just says "Hardkopy", with no
special syntax.

The reason: somebody asks for the first product mention on each page to look
special. Here that's one typed function that says exactly that, and the `.md`
files stay just words. Without it, authors add markup by hand, and apply it
inconsistently.

Nobody has tried this, and the design is left to the session that does the work.

# note-4: will `website/` hold one site or two?

The author expects the site to become more than docs, such as a landing page as
well. The author chose `website/doc/` as the documentation site's folder, and
hasn't decided between two ideas for the structure:

- The author's: split it into separate things, such as `website/doc/` and
  `website/landing/`. They might end up on different tech: the help site on a
  proper tool for writing help, possibly not Hardkopy at all, and the landing
  site as something flashier.
  - Still to be explored: Hardkopy's goal page says documentation is one of the
    things it's for, so people will ask why its own docs use something else.
- Claude's: keep one site, with a landing section and a docs section. Hardkopy
  already supports sections, and separate sites would each need their own
  `package.json`, Hardkopy install and build.

# note-5: say "consumer-site" where plain "site" is unclear

The docs mostly say "site" for a project that uses Hardkopy, and sometimes that
misleads: `rules.md` says a compile "fails on the site's machine", which sounds
like a web server. It means the computer of somebody who installed Hardkopy. The
author wants the docs to say "consumer-site", because "consumer" makes the
relationship to Hardkopy clear.

The term needs a definition, and the model page's "Terminology" section already
defines "site". Something like: a consumer-site is a project that installs
Hardkopy and uses it to build a website.

How widely to use it is still open. The author leans towards everywhere. Claude
suggests the full phrase at first use in each doc, and wherever Hardkopy and the
site are in the same sentence.

# note-6: write down how Hardkopy uses npm

How Hardkopy uses npm is deliberate, but the reasons are split between
`package.json.md`, the rules page and the site anatomy page. Some are only in
`doc/ai/temp/shorn/dependency-approach/approach.md`, which will be deleted. The
author wants it all written down for two different readers, and it may take more
than one file.

For somebody working on Hardkopy:

- Versions are pinned because the author prefers that. It isn't advice for
  consumer-sites.
- The versions under `peerDependencies` are ranges on purpose, because the
  consumer-site chooses those versions.
- Hardkopy is only tested with npm 12.

For somebody with a consumer-site, where `hardkopy/doc/consuming-hardkopy.md` is
only a TODO that the top readme already links to:

- What Hardkopy's use of npm requires of them, and what they need to understand
  about it. How they manage their own versions is up to them.
- The author leans towards requiring npm 12 in `engines`, but hasn't decided. npm
  only warns about `engines`, unless the consumer-site sets `engine-strict=true`.
  Today `package.json.md` says that nobody is forced to upgrade from npm 11.
- A consumer-site gets Hardkopy from git, so it can quickly switch to its own
  fork, and relax or pin whatever it needs. Its project doesn't otherwise change,
  and the fork is then its own responsibility.
  - Normally, using your own version of a package means publishing it, or copying
    it into your repo (vendoring). Most people have never published an npm
    package, and in a company it also means dealing with the package server,
    policies and politics. A git dependency avoids all of that.
  - With LLMs, "fork it and fix it yourself" is far more realistic than it used
    to be. Together, these lower the risk of using Hardkopy.

# note-7: Hardkopy has no license

The repo is public but has no license, so other people have no clear permission
to change or reuse the code. That undercuts telling them to fork it. The author
wants to think about this more, and nothing is decided.
