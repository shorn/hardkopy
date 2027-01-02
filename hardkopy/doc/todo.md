Work on Hardkopy that is decided and not done yet. Ideas that nobody has
decided on are in [vision.md](/website/doc/src/page/design/vision/vision.md).

# code cleanup 

## build binds a websocket port it never uses

Every `createHost` (`internal/build/host.ts`) brings up vite's HMR websocket on its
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

`internal/build/dev-server.ts` carries a `RenderState` flag so the watcher knows to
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
(`internal/build/compile.ts`) is the strongest candidate: a recursive walk with dedup
and a cycle guard that silently drops stylesheets when wrong. Others: `dedent`,
`splitOnSentinels`, `routeFor`, `routeToOutFile`, `urlsInCss`.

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

## puml diagrams converted to svg in pipeline


# full-content feed entries

FeedEntry carries plain text only (declaration/feed.ts). An entry wanting the
rendered article HTML needs render access into prerender — a Hardkopy hook.
Build it when a real feed wants full content.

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

# a site can't preload a script that Hardkopy builds

- Preload is a `<link>` in a page's head that has the browser download a file early. A site
  can write one for a file in `public/`, because importing the file gives its address.
- It can't for the script of an island, or for the one that starts the islands, because
  nothing gives a site their addresses. Hardkopy never preloads anything by itself, and
  shouldn't: whether it's worth it is up to the site.

# a file that the build makes for the browser

- An index for searching the full text of a site has to be made from the finished pages, and
  downloaded by a script. A site can't declare such a file yet.
- A design was settled at the end of 2026, and tried in a prototype. A site would write
  `builtFile(import.meta, 'full-search-index.json', (pages) => …)` in a file of its own. The
  build would call the function once every page is rendered, and browser code that imports the
  file would only get its address, as it does for a page.

# a redirect can't start from an address that ends in `/`

- Some website tools end every page's address in `/`, so a site that moves to
  Hardkopy from one of them has old links such as `/help/`. The page is now
  `/help`, and the old links get the not-found page.
- `Sitemap.redirects` exists for old addresses, but the build refuses one that
  ends in `/`. Each redirect is written as one file, named by adding `.html` to
  the old address, and that gives no usable name for `/help/`.
- The obvious file is `help/index.html`, which many hosts return for `/help/`.
  Two things need an answer first.
  - A private S3 bucket behind CloudFront, which is how kopi.cloud is hosted,
    doesn't do that. The site's deploy step would have to store the file under
    the name `help/`.
  - `/help` has to keep returning `help.html` when `help/index.html` is there
    too. Nobody has checked that on a real host.
- kopi.cloud moved from such a site. Its not-found page suggests the right page
  instead, in the kopi repo's `website/kopi.cloud/src/not-found/`.
- Decide whether `redirects` should accept these addresses, or whether they stay
  the site owner's problem, as
  [Turning the output into a website](/website/doc/src/page/design/website-lifecycle/website-lifecycle.md)
  says now.

# documentation support

What features would hk need in order to publish a documentation site of itself?
