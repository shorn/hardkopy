# plan: publish the documentation site to GitHub Pages

Publish Hardkopy's (HK's) documentation site, `website/doc/`, at
`https://shorn.github.io/hardkopy/`.

- The author hasn't accepted this plan yet.
- `/doc/ai/skill/plan-writing/skill.md` says how to act on a plan.

## the problem

HK assumes that a site is at the root of its domain. It writes links such
as `/design/goal`, and here the right link is `/hardkopy/design/goal`. This plan calls
`/hardkopy` the prefix.

## goal

- The author clicks a button on GitHub, and the site is built and published.
- Any site built with HK can have a prefix, and works the same in `dev`, in `preview`
  and when published.
- The published site has a `sitemap.xml`, to help search engines find its pages.

## decisions

1. The build adds the prefix, and no deploy step changes the output afterwards. A site
   already gives the build its address, for `sitemap.xml` and feeds, so links can use
   the same address. The cost is that the output only works at that address.
2. The site's address is written in one place, its `site.ts`.
3. HK never changes a URL that somebody typed. With the prefix, a typed link to
   `/hardkopy/help` works, and a typed link to `/help` fails the build. Silently adding
   the prefix would be magic, and confusing to read. Links that HK works out, from
   `routeTo` or a relative link in markdown, include the prefix.
4. Publishing is started by hand, and not by a push. The built site isn't committed.

## for the author to decide

- Does decision 3 cover typed URLs in markdown and CSS, as well as in TSX? Claude
  suggests that it does, so that there's one rule.
- Do the routes and redirects in a site's sitemap module include the prefix? Claude
  suggests that they don't, because they say where a page is within the site.

## how done is checked

- A site with no prefix builds to exactly the same files as before.
- With the prefix, every page, link and style works in `dev`, in `preview` and on the
  published site. So does the not-found page, and every address in `sitemap.xml`.
- With the prefix, a typed link to `/help` fails the build.
- HK's docs describe what a prefix does.

## out of scope

- A custom domain, a second website such as a landing page, and search.

## traps

These go wrong without an error.

- HK's code for full addresses drops the prefix: `/help` becomes
  `https://shorn.github.io/help`.
- A redirect page has its target in a `<meta>` tag as well as in a link, and the link
  check only sees the link.
- The site installs HK from GitHub, at the commit in its lockfile. So the button can
  publish a site built with an older HK than the one on `main`.
