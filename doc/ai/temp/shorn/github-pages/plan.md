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
- Any consumer-site can tell HK the full address it will live at, prefix included,
  and everything HK writes is right for that address.
- `dev` and `preview` serve the site under the same prefix.
- The published site has a `sitemap.xml` with the right addresses, to help search
  engines find the pages.

### decisions

- The prefix is added by the build, and not by a deploy step afterwards.
  - A site already gives the build its address, as `canonicalBase`, for the files that
    need full addresses: `sitemap.xml` and the feeds. Using it for links as well
    finishes that idea.
  - HK writes most of the URLs itself, so it can write them correctly. Adding the
    prefix later means finding URLs in finished files, and in a script a URL can't be
    told from other text.
  - The cost is that the output only works at the address it was built for. The author
    accepts that. kopi's site already has one build for each environment.
- A site with no prefix gets the output it gets today. So the output is still a generic
  format for other hosts, such as S3 with CloudFront or Cloudflare.
- The address is written once, in the documentation site's `site.ts`, and its scripts
  pass it to HK. kopi's site does the same.
- `dev` and `preview` both use the prefix, because HK's rule is that a page comes out
  the same in dev and in the build. The author wants them to differ only if a real
  constraint requires it.
- HK has no deploy tool, and isn't meant to have one. A deploy belongs to the
  consumer-site, whose owner chooses the host.
  - HK can provide tools that help a site build its deploy. GitHub Pages is a popular
    target, so deploying to it should be a good experience.
  - The documentation site's workflow is the example for others to copy. With the
    prefix added by the build, the output needs no changes for GitHub Pages, and
    GitHub's own actions upload it.
- Publishing is started by hand. The author doesn't want a build on each push.
- The built site isn't committed to any branch. The workflow hands it to GitHub Pages
  as an artifact, which is a file attached to a workflow run.
- There's no custom domain for now.
- Authors can write relative URLs or URLs that start with `/`, and HK forces neither.
- Source code refers to source files, and the build turns each reference into a URL. So
  the prefix doesn't affect imports, `routeTo`, or what the IDE does with them, such as
  autocompletion and errors for a missing file. A change of prefix changes no page.
- HK never changes a URL that the author typed. What is typed is what gets published.
  - So under the prefix, a typed link to `/hardkopy/help` is right, and a typed link to
    `/help` fails the build. The error should name the address that was probably meant.
  - The author doesn't want magic. A link that silently became another one would be
    confusing to read, and would make people wonder what other hidden rules there are.
    The address is in the site's own `site.ts`, so the prefix isn't a surprise.
  - This holds wherever a URL can be typed: TSX, markdown and CSS.
  - A link made from a reference to a page, with `routeTo` or a relative link in
    markdown, isn't a typed URL. HK works out the URL, so it includes the prefix.
  - An image reference in markdown that starts with `/asset-root/` isn't a typed URL
    either. It names a source file, so it never has the prefix.
  - The IDE can't check a typed URL, because to TypeScript it's only text. That's
    accepted, because the build checks it and `routeTo` is the normal way to link.
  - A page's route and a redirect's old address are also typed, in the sitemap module,
    and say where something is within the site. Whether they include the prefix is open.

### how done is checked

- A site with no prefix builds to the same files, byte for byte, as before this work.
- Under the prefix, in `dev` and in `preview`, every page loads with its styles, and
  every internal link works. Nothing asks for a URL outside the prefix.
- Under the prefix, a typed link to `/help` fails the build, and one to
  `/hardkopy/help` works.
- The same holds on the published site, and an address that doesn't exist shows the
  site's own not-found page, with its styles.
- Every address in the published `sitemap.xml` opens a page.
- The author publishes a change with the button.

### out of scope

- The landing page, or any second website. GitHub allows one Pages site per repo, so
  a second one has to be hosted some other way.
- A link from the documentation site to a Google search of its pages. The author wants
  to consider it later.
- Search, and anything else from phases 2 and 3.

### traps

- HK makes full addresses with `new URL(route, canonicalBase)`, which drops the
  prefix: `/help` against `https://shorn.github.io/hardkopy` gives
  `https://shorn.github.io/help`. Nothing reports it.
- A redirect page has its target in a `<meta http-equiv="refresh">` tag as well as in
  a link. If the first has no prefix, the redirect goes to the wrong address, and the
  link check doesn't see it.
- Search engines only read `robots.txt` at the root of a domain, so one at
  `/hardkopy/robots.txt` does nothing. The author has to submit the sitemap in Google
  Search Console.
- The documentation site installs HK from GitHub, at the commit in its lockfile. That
  has two effects: a change to HK has to be pushed before the site can use it, and
  the button builds with the HK that the lockfile names, which can be older than
  `main`.
- In dev, the browser loads source files through Vite, so those have to be served under
  the prefix too. Vite has a `base` setting for this, but nobody has tried it with HK,
  which runs Vite inside its own server.
- A page can have a file and a folder of the same name, `help.html` beside `help/`.
  GitHub Pages is believed to serve `help.html` at `/help` even then, but nobody has
  checked.
- [output-format.md](/website/doc/src/page/design/output-format/output-format.md)
  says that a file's place in the output is its URL. With a prefix that's no longer
  quite true, so the doc has to change with the code.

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
- A deploy step is for what only the host needs, such as kopi's renaming of
  `help.html` to `help` for S3.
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
    `routeTo(goal)` becomes `'/hardkopy/design/goal'`, prefix included.
- A page can already call `routeTo` and pass the result to an island as a prop. An
  island is a part of a page that has browser code.
- The manifest of everything that has an address exists only at build time.
  - It's mostly there already, as the route table and the list of served files that
    the link check uses.
  - Shipping the whole manifest to the browser would give each script a list of the
    site in order to use one entry. A script that needs the whole list, such as
    search, can ask for it.
- A path typed by hand in browser code can't be stopped by types, because `fetch`
  accepts any string. A lint rule could flag it.
- A relative path in `fetch` starts from the page's address and not from the script's.
  The same island on `/help` and on `/design/goal` would ask for different files.
- The author doesn't like making people wrap each path in a helper function.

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
