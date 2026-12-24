# plan: publish the documentation site to GitHub Pages

- GitHub Pages is GitHub's hosting for static websites. This plan puts
  Hardkopy's (HK's) documentation site, `website/doc/`, on it at
  `https://shorn.github.io/hardkopy/`.
- The author hasn't accepted this plan yet. It comes from a conversation on
  2026-12-24, and nothing in it has been built or tried.
- The work is in three phases. Only phase 1 is planned. Phases 2 and 3 say where
  the work might go, and can change once phase 1 is done.
- `/doc/ai/skill/plan-writing/skill.md` says how to act on this plan.

## the problem

- The site will live in a folder, `/hardkopy/`, and not at the root of its domain.
- HK writes URLs that start at the root, such as `/design/goal` and
  `/assets/pack-abc.css`. On GitHub Pages a browser would ask for
  `shorn.github.io/design/goal`, which doesn't exist. Styles, scripts and links
  would all break.
- This plan calls `/hardkopy` the prefix.

## phase 1: publish the documentation site

### goal

- The author clicks a button on GitHub, and the documentation site is built from
  this repo and published.
- The documentation site has its own deploy script, in `website/doc/`. It turns the
  build output into what GitHub Pages needs, and that includes adding the prefix.
- HK has tools that make such a script easy to write, for this site and for any other
  consumer-site that deploys to GitHub Pages.
- The author can look at that copy locally, under the prefix, before publishing it.

### decisions

- The prefix is added in the deploy step, and the build doesn't know about it.
  - The build output is a generic format, meant as the input to a deploy for any
    host: GitHub Pages, S3 with CloudFront, Cloudflare. The address is a fact about
    one host.
  - [output-format.md](/website/doc/src/page/design/output-format/output-format.md)
    and
    [website-lifecycle.md](/website/doc/src/page/design/website-lifecycle/website-lifecycle.md)
    already describe the output this way.
- The deploy script is part of the consumer-site, and not part of HK. The script is
  what knows that the target is GitHub Pages, and what the prefix is.
  - HK has no deploy tool, and isn't meant to have one. A site's owner chooses the
    host and builds the deploy pipeline.
  - kopi's site, the first HK consumer-site, already works this way, and its script is
    the model for this one. It runs after the build, and doesn't build anything
    itself. It checks the output and refuses to deploy, with a reason, if something is
    wrong. It works out everything it will do before it does any of it.
  - One thing differs. kopi's script uploads the files itself. This one ends with a
    folder that's ready to publish, and GitHub's own actions upload it.
- HK provides tools for a site's deploy script to call. Adding a prefix to the URLs in
  the output is the one that this work needs.
  - Such a tool does one job on the output, and is told the prefix. It doesn't know
    about GitHub.
  - GitHub Pages is a popular target, and HK's own documentation is hosted there. So
    writing a deploy to it should be a good experience, and not something that each
    site has to work out from nothing.
- The documentation site's deploy script and workflow are the example for others to
  copy.
- Publishing is started by hand. The author doesn't want a build on each push.
- The built site isn't committed to any branch. The workflow hands it to GitHub Pages
  as an artifact, which is a file attached to a workflow run.
- There's no custom domain for now.
- Authors can write relative URLs or URLs that start with `/`, and HK forces neither.
  Adding the prefix leaves relative ones as they are.
- Phase 1 doesn't deal with URLs inside scripts, because the documentation site ships
  no JavaScript. Phase 2 has the first real need for that.

### how done is checked

- The build output is the same, byte for byte, as before this work.
- Under the prefix, locally, every page loads with its styles, and every internal
  link works. Nothing asks for a URL outside the prefix.
- The same holds on the published site, and an address that doesn't exist shows the
  site's own not-found page, with its styles.
- The author publishes a change with the button.

### out of scope

- The landing page, or any second website. GitHub allows one Pages site per repo, so
  a second one has to be hosted some other way.
- Search, and anything else from phases 2 and 3.

### traps

- A site can have `sitemap.xml`, feeds and canonical links by setting `canonicalBase`,
  and those don't work with a prefix. HK makes these addresses with
  `new URL(route, canonicalBase)`, which drops the path: `/help` against
  `https://shorn.github.io/hardkopy` gives `https://shorn.github.io/help`. Nothing
  reports it.
  - `canonicalBase` is the one fact about the address that the build is already given,
    because those files need full addresses. So the build isn't free of the address for
    a site that sets it. How that fits with adding the prefix at deploy is open.
  - The documentation site doesn't set `canonicalBase` today. HK's tool for
    adding a prefix has to handle such a site or refuse it, and not write wrong
    addresses.
- A redirect page has its target in a `<meta http-equiv="refresh">` tag as well as in
  a link. If the tool misses the first, the redirect goes to the wrong address.
- A site with scripts could use the tool before phase 2 is done, and have broken URLs
  in its scripts without being told.
- The documentation site installs HK from GitHub, at the commit in its lockfile. That
  has two effects: a change to HK has to be pushed before the site can use it, and
  the button builds with the HK that the lockfile names, which can be older than
  `main`.
- A page can have a file and a folder of the same name, `help.html` beside `help/`.
  GitHub Pages is believed to serve `help.html` at `/help` even then, but nobody has
  checked.

## phase 2: simple search on the documentation site

- A search box finds pages by title and heading. The browser downloads the index
  when the reader opens the search, and not before.
- Search belongs to the documentation site, and isn't a feature of HK. HK only
  provides what a site needs in order to build it.
- Phase 2 needs two things that HK doesn't have.
  - A checked way for browser code to refer to an address, which works under a
    prefix.
  - A way for a site to add a file that is made from the finished pages.
- The appendix has the ideas for both.

## phase 3, optional: detailed search

- A toggle in the search box downloads a second, larger index with the full text of
  the pages, and searches that too.
- The author is happy with a toggle, because developers are the readers of this site.

## appendix: ideas for phases 2 and 3

These are notes from the conversation, and not decisions, except where a point says
that the author wants something.

### what goes where

- Build time is when HK knows every page, file and address. So all the checking
  happens then, and so does any work that can be done ahead.
- Deploy time only adapts the finished output to a host.
- The browser gets answers that were already worked out.
- A link, a script that needs one address, and a search index all follow the same
  pattern. They differ in how much is worked out at build time, and in the effort.

### addresses in browser code

- The author wants a bad address to fail at build time, whether it's in browser code
  or in HTML, and whether it's relative or starts with `/`. That's one of the points
  of HK.
- The author only cares about sites written in TypeScript, so the design can rely on
  types.
- The idea to beat: browser code imports the thing it refers to, and never types a
  path.
  - Images already work like that. HK generates a small type file for each one, called
    a sidecar, so importing an image that doesn't exist is an error in the editor.
    Other files, such as JSON, have no sidecar yet.
  - Pages have `routeTo`, but it only works while a page is being built. In a browser
    it would have no route table to look in, and importing the page could pull the
    whole page into the script.
  - So HK would replace the call, at build time, with the one address it stands for:
    `routeTo(goal)` becomes `'/design/goal'`.
- A page can already call `routeTo` and pass the result to an island as a prop. An
  island is a part of a page that has browser code.
- The manifest of everything that has an address exists only at build time.
  - It's mostly there already, as the route table and the list of served files that
    the link check uses.
  - Shipping the whole manifest to the browser would give each script a list of the
    site in order to use one entry. A script that needs the whole list, such as
    search, can ask for it.

### how the deploy step finds those addresses

- In a script, an address is only a string, so the deploy step can't tell it from
  other text. An address inside an island's props has the same problem.
- HK writes the address itself when the code imports it, so HK can mark it.
  - One possible mark is `/./` at the start. A browser treats `/./design/goal` as
    `/design/goal`, so the output still works unchanged in preview. Comparing it with
    `location.pathname` as text fails, because the browser removes the `/./` there.
- Other ideas that came up:
  - Change any string that exactly matches a file in the output. That needs no mark,
    but it can change text that only looks like an address, and it misses an address
    built from pieces, such as `'/blog/' + slug`.
  - Have the author wrap each address in a helper function that adds the prefix in the
    browser. The author doesn't like making people write that.
- A path typed by hand in browser code can't be stopped by types, because `fetch`
  accepts any string. A lint rule could flag it.
- A relative path in `fetch` starts from the page's address and not from the script's.
  The same island on `/help` and on `/design/goal` would ask for different files.

### a gap in today's link check

- HK checks links that start with `/`, links to a `#section`, links in markdown, and
  `url()` in CSS.
- It doesn't check a relative link typed by hand in TSX: `link-audit.ts` skips those on
  purpose. The author expected them to be checked. The fix doesn't depend on any phase.

### the search index

- The index is made from the finished pages, so there's no source file for browser code
  to import. Feeds may be the pattern to copy: a site declares a feed, HK generates it,
  and its address is known and checked.
- The simplest version needs nothing new from HK: the site's own build script writes the
  index after `build()` returns. But then search doesn't work in the dev server, and HK
  can't check the index's address.
- Page addresses in the index can be relative to the index file. Then only the address
  of the index itself needs the prefix.
- Headings have ids, so a result can link straight to a section.

### scale

- HK is for tiny to medium-sized sites. The search design should still work if HK's
  documentation grew to a medium size, and doesn't have to work for a huge site.
- As a rough guess, the full text of 500 pages is about 1 MB compressed. One file is
  probably enough for phase 3.
- If one file is too big, the index can be split by word, so that a search downloads
  only the pieces it needs. With that, the toggle has no purpose.
- [Pagefind](https://github.com/Pagefind/pagefind) is an existing tool that builds a
  split index from finished HTML. It's worth trying on the built site before writing
  anything for phase 3.

### GitHub Pages

- The deploy step unpacks its own copy of the artifact. The site stays up after the
  artifact expires.
- GitHub shows the history of deploys, but not the files being served or any access
  logs. HTTP headers, including caching, can't be changed.
- There's no rollback button. Going back means running an older workflow run again,
  or publishing older code.
- A site can be up to 1 GB, with about 100 GB of traffic a month, and can't be used
  to run an online business.
- If this repo's Pages site is ever given a custom domain, the `github.io` address
  redirects to it.
- Cloudflare Pages, Netlify and similar hosts serve a site at the root of its own
  subdomain, so they need no prefix. They can also set headers and do real redirects.
