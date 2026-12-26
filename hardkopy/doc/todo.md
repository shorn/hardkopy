Work on Hardkopy that is decided and not done yet. Ideas that nobody has
decided on are in [vision.md](/website/doc/src/page/design/vision/vision.md).

# code cleanup 

## build binds a websocket port it never uses

Every `createHost` (`internal/host.ts`) brings up vite's HMR websocket on its
default port in middleware mode — build's host included, which never has a
browser client. Two hosts at once (a build beside a dev server, two dev
servers) fight over it; the loser logs a red "Port 24678 is already in use"
and carries on.

Observed on vite 8.0.16: `hmr: false` still binds it; `ws: false` does not;
`hmr: { server }` rides a passed http server instead of binding its own. So:
build's host takes `ws: false`, and dev creates its http server first and
hands it in, putting HMR on the dev port itself. Spiked and reverted — all
dev tests passed, including hot reload.


## can dev-server's render-broken flag go away?

`internal/dev-server.ts` carries a `RenderState` flag so the watcher knows to
call `invalidateAll()` after a failed render: a module whose transform failed
never joined the graph, so the edit that fixes it invalidates nothing.

Invalidating on every `src/` edit instead would delete the flag, the parameter
on both functions, and the branch — but it re-transforms the whole sitemap
graph on the first request after every save. Deferred because that cost is
unmeasured, not because the current shape is better. Measure on a site
larger than six pages.

# unit tests for the pure functions

Later, and few: the interesting behaviour is integration, and the pure
functions are small. The shape that earns one is a pure function whose input is
a plain value — a hand-written manifest is data, not a mock. `collectCss`
(`internal/bundle.ts`) is the strongest candidate: a recursive walk with dedup
and a cycle guard that silently drops stylesheets when wrong. Others: `dedent`,
`splitOnSentinels`, `routeFor`, `candidatePaths`, `routeToOutFile`.

Settle this first: almost none of them are exported. Testing them means
widening the module surface for the test's sake, or reaching them through the
public function and no longer unit-testing.

# investigate other features

we have HMR, but what other quality of life features do other frameworks offer
that hk should simulate?

Surveyed 2026-08. The survey stayed in the kopi repo with the other working
notes — graduate items from there into this file or vision.md as they get
decided.

# image pipeline and article images

## svg images committed

## puml diagrams converted to svg in pipeline


# full-content feed entries

FeedEntry carries plain text only (declaration/feed.ts). An entry wanting the
rendered article HTML needs render access into prerender — a Hardkopy hook.
Build it when a real feed wants full content.

# a .html file in public/ has two answers

- [output-format.md](/website/doc/src/page/design/output-format/output-format.md) says a `.html` file
  is a page, whose URL is its path without `.html`. Preview follows that, so
  it answers `public/verify.html` at `/verify` and not at `/verify.html`.
- The build's link check disagrees: it accepts a link to `/verify.html`,
  because the file ships from `public/` at that path.
- No consumer-project has such a file today. Decide which is right when one does.

# the name "sitemap" means three things

- Three things carry the name: the value in which a consumer-project declares the
  site's pages (`src/sitemap.tsx`), the generated `sitemap.xml`, and a site's own
  `/sitemap` page.
- So a sentence that says "the sitemap" is ambiguous. Decide whether the
  Hardkopy concept needs a different name.

# tell a consumer-project which Hardkopy commit it uses

- Add a function that a consumer-project's scripts can call to get the Hardkopy
  commit, so that the site can show what it was built with. The version can't say,
  because it is `0.0.0` for every Hardkopy.
- Today a consumer-project has to pick the commit out of its own
  `package-lock.json`, so it has to know how npm lays that file out.
  Consumer-projects install Hardkopy from git because Hardkopy says to, so Hardkopy
  should be what knows this.
- kopi.cloud does it in `readPinnedHardkopyCommit()`, in the kopi repo's
  `website/kopi.cloud/script/build.ts`. The new function would replace that.
- Decide which commit the function returns. `package-lock.json` has the one that
  the consumer-project asked for, and an older one can still be installed
  ([Site anatomy](/website/doc/src/page/design/site-anatomy/site-anatomy.md)
  says when). npm's own record, `node_modules/.package-lock.json`, is no better:
  in that case it names the one asked for too.

# documentation support

What features would hk need in order to publish a documentation site of itself?
