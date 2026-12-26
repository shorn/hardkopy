# plan: publish the documentation site to GitHub Pages

Publish Hardkopy's (HK's) documentation site, `website/doc/`, at
`https://shorn.github.io/hardkopy/`.

- The author accepted this plan on 2026-12-24.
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

1. The build adds the prefix, and not the deploy. A site already gives the build its
   address, for `sitemap.xml` and feeds, so links can use the same address. The cost is
   that the output only works at that address.
2. The site's address is written in one place, its `site.ts`.
3. HK never changes a URL that somebody typed, in TSX, markdown or CSS. With the
   prefix, a typed link to `/hardkopy/help` works, and a typed link to `/help` fails the
   build. Silently adding the prefix would be magic, and confusing to read. Links that
   HK works out, from `routeTo` or a relative link in markdown, include the prefix.
4. A route or a redirect in a site's sitemap module is written without the prefix:
   `/old-name`, and not `/hardkopy/old-name`. It says which page is meant within the
   site, and isn't a link. Claude chose this, because the author saw arguments for both.
5. Publishing is started by hand, and not by a push. The built site isn't committed.
6. The site has its own deploy script, `website/doc/script/deploy.ts`, which the GitHub
   workflow runs between the build and GitHub's own upload. It refuses to publish a site
   that is empty or plainly broken, because publishing replaces the whole live site.
   Anything that only GitHub Pages needs also belongs there, and not in HK.
7. The deploy script is written in clear stages, like the one for kopi.cloud, HK's first
   consumer-project (`website/kopi.cloud/script/deploy.ts` in the private repo `shorn/kopi`,
   which must not be changed): read the arguments, list the files, find every reason not to deploy,
   and only then act. The author can run it locally without publishing anything.

## how done is checked

- A site with no prefix builds to exactly the same files as before, and HK's existing
  tests pass without being changed.
- HK has new functional tests for a site with a prefix, covering the build, `dev` and
  `preview`. `/hardkopy/doc/code/testing.md` says how HK is tested.
- With the prefix, every page, link and style works in `dev`, in `preview` and on the
  published site. So does the not-found page, and every address in `sitemap.xml`.
- With the prefix, a typed link to `/help` fails the build.
- The deploy script refuses an empty output folder, and says why. This is checked by
  hand: the author doesn't want automated tests of the deploy script or the workflow.
- HK's docs describe what a prefix does.

## out of scope

- A custom domain, a second website such as a landing page, and search.

## traps

The first is an assumption that nobody has checked. The others go wrong without an
error.

- GitHub Pages is believed to serve HK's output as it is: `help.html` at `/help`, even
  when there's also a `help/` folder. If it doesn't, the deploy script has to change the
  output to suit.
- HK's code for full addresses drops the prefix: `/help` becomes
  `https://shorn.github.io/help`.
- A redirect page has its target in a `<meta>` tag as well as in a link, and the link
  check only sees the link.
- The site installs HK from GitHub, at the commit in its lockfile. So the button can
  publish a site built with an older HK than the one on `main`.
