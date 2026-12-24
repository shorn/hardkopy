# later ideas: search, and addresses in browser code

- Notes for the author, from a conversation on 2026-12-24 about what might follow once
  the documentation site is on GitHub Pages.
- This isn't a plan, and no session should build from it. Nothing here is decided,
  except where a point says that the author wants something, and nothing has been tried.
- "The prefix" is `/hardkopy`, the folder that the site is published in.

## simple search on the documentation site

- A search box finds pages by title and heading. The browser downloads the index
  when the reader opens the search, and not before.
- Search belongs to the documentation site, and isn't a feature of HK. HK only
  provides what a site needs in order to build it.
- It needs two things that HK doesn't have.
  - A checked way for browser code to refer to an address, which works under a
    prefix.
  - A way for a site to add a file that is made from the finished pages.

## detailed search, optional

- A toggle in the search box downloads a second, larger index with the full text of
  the pages, and searches that too.
- The author is happy with a toggle, because developers are the readers of this site.

## ideas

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
  purpose. The author expected them to be checked. The fix doesn't depend on search.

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
  probably enough for detailed search.
- If one file is too big, the index can be split by word, so that a search downloads
  only the pieces it needs. With that, the toggle has no purpose.
- [Pagefind](https://github.com/Pagefind/pagefind) is an existing tool that builds a
  split index from finished HTML. It's worth trying on the built site before writing
  anything for detailed search.

### GitHub Pages

- Search engines only read `robots.txt` at the root of a domain, so one under
  `/hardkopy/` does nothing. The author has to submit the sitemap in Google Search
  Console.
- The author may want a link from the site to a Google search of its pages.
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
