# How it works

All the code is in the `hardkopy` folder inside the folder that you cloned.
Paths on this page, such as `tooling/build.ts`, start in that inner folder.

Start with the function `build()`, in `tooling/build.ts`. With the details left
out, such as most of the arguments, this is what it does:

```ts
const host = await createHost();                      // internal/host.ts
const sitemap = await loadSitemap(host);              // internal/host.ts
const routes = buildRoutes(sitemap);                  // internal/routes.ts
const packs = await bundlePacks(sitemap);             // internal/bundle.ts
const { prerenderPage } = await loadPrerender(host);  // internal/host.ts
const pages = routes.map((route) => prerenderPage(route, packs));  // internal/prerender.tsx
await compose(pages);                                 // internal/compose.ts
```

`createHost()` starts Vite's dev server, in the middle of a build. No browser
ever connects to this server, which the code calls the host. The host is there
to load the site's code, because node can't load `.tsx` or markdown, and Vite
can.

`loadSitemap()` has the host load the site's `src/sitemap.tsx`. That file
imports every page, so now the whole site is loaded. On the way,
`internal/md-transform.ts` puts the text of each markdown file in a module, and
`internal/image-modules.ts` gives each image the name that it's published under.
The build stops here if a page imports an image that doesn't exist, or if a link
in markdown goes to a file that doesn't exist.

`buildRoutes()` works out the route of each page, such as `/pricing`.

`bundlePacks()` makes the scripts and stylesheets for the browser. A pack is a
file in the site that says what a page loads in the browser, and `bundlePacks()`
runs an ordinary Vite build on all the packs. So there are two Vites. The host
loads pages, and never writes anything to `out/`. The pack build writes its
files to `out/bundle/`, and never sees a page. That's why Hardkopy has its own
plugin for images. The pack build doesn't know about an image on a page, and the
host would give the image a URL that only works in dev.

`prerenderPage()` turns one page into HTML. First it calls the site's `shell()`,
which puts the HTML around the page. Then React renders the result. While React
renders, `internal/md-ast.ts` parses the page's markdown, and `routeTo()`, the
function for a link to another page, looks up the other page's URL. `routeTo()`
only works during `prerenderPage()`. At the top of a page's file it fails with
an error, because that code runs earlier, when `loadSitemap()` loads the page.

`prerenderNotFound()` does the same as `prerenderPage()`, for the site's
not-found page. So if you change what `shell()` gets, remember that this page
has no route.

`compose()` gets the HTML of all the pages, before any of it is written. First,
`internal/link-audit.ts` checks the links in the HTML. The check has to wait
until now, because a link to `/help#refunds` is only right if the finished help
page has something with the id `refunds`. Then `compose()` empties `out/site/`,
and writes everything. So when a link is broken, your last good build is still
there.

A site calls three more functions:

- `dev()` goes through the steps above for one page at a time, whenever the
  browser asks for a page. It leaves out `bundlePacks()`, because Vite gives the
  browser the source files, and it leaves out `compose()`. So `dev()` doesn't
  notice a mistyped URL in a TSX page, but a build does. The code is in
  `internal/dev-server.ts`.
- `prepare()` runs before `build()` and `dev()`. It writes a small type file for
  each `.md`, `.css` and image, so that tsc knows what an import of that file
  gives you. The code is in `internal/sidecar.ts`.
- `preview()` serves the files in `out/site/`, without Vite.

[Make a change](./make-a-change.md) says how to see your change in a site, and
[Tests](./test.md) how to run the tests.

## Finding the right file

If you have an error message, search the inner folder for its words. If you
don't, the names of the folders help:

- `tooling/` has the functions that a site's scripts call, and their options.
- `declaration/` has the types of what a site writes, such as a page or a feed.
  (`pack.ts` in there also has code that runs in the browser.)
- `build-library/` has what the pages import, such as `routeTo()`.
- `browser/` has the code that runs in a visitor's browser. Keep that code
  small.
- `internal/` has the rest. A site can't import from `internal/`.

Two things aren't where you'd look first. `sitemap.xml`, `robots.txt` and the
feeds are in `internal/compose.ts`. The `<script>` and `<link>` tags aren't in
Hardkopy at all, because the site's shell writes them.

Comments in the code name other docs. `rules.md`, `goal.md` and the like are
notes on the design, in `website/doc/src/page/design/` in your clone.
`doc/code/` and `doc/todo.md` are in the inner folder.

## Some files are loaded twice

It's hard to see this in the code, and sooner or later it gets you.

Node runs the site's scripts, so node loads `tooling/` and most of `internal/`.
Vite loads the site's pages, so Vite also loads `build-library/`, which the
pages import. `loadPrerender()` has Vite load `internal/prerender.tsx` as well,
because `prerender.tsx` and the pages have to use the same copy of React.

Both node and Vite need `routes.ts`, `entries.ts` (which lists the packs),
`address.ts` and `md-ast.ts`, all in `internal/`. So there are two copies of
each of these four files in memory, and a variable in one copy has nothing to do
with the same variable in the other copy. That's why these two things go wrong:

- You make `build()` set a variable at the top of `routes.ts`, and read the
  variable in a page. The page reads the one in Vite's copy, and `build()` has
  set the one in node's copy. Pass the value to `prerenderPage()` as an argument
  instead.
- You replace `loadPrerender()` with an ordinary import of `prerender.tsx`,
  because that looks simpler. Then `prerender.tsx` uses node's copy of
  `routes.ts`, and every `routeTo()` in the site fails.

## A route isn't a URL

A site can be in a folder of its domain, such as
`https://acme.github.io/my-site`. If a page there has the route `/pricing`, its
URL is `/my-site/pricing`. The code calls `/my-site` the prefix. When your code
writes a URL, put the prefix in front of the route: `${prefix}${route}`. When
your code gets a URL and needs the route, `withoutPrefix()` in
`internal/address.ts` takes the prefix off.

For a site that isn't in a folder, the prefix is empty, so you don't notice that
you forgot it. The documentation site is in a folder, so try your change there.
