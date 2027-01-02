# Hardkopy internals

What's in this folder, for whoever changes Hardkopy itself. A consumer-project can't import
anything from here. What it can import is in [../readme.md](../readme.md).

Each folder is for one part of the work. Put a new file with the part that it's about, and not
with whatever uses it. The words are those of the
[concept model](/doc/concept-model/definitions.md).

## Folders

- `source/` — what goes into a build: the site's own files
  - `source-model` is every file that the site uses, what refers to it, and what happens to it
  - `file-kind` is the list of the file-kinds that Hardkopy knows, and `content-type` says what dev
    sends each as
  - what an import of each file-kind gives: `published-kind` for images and fonts, `md-transform`
    and `md-ast` for markdown, `stylesheet-module`, `public-file`, and `unknown-kind` for the rest
  - `imported-file` has every file that an import publishes, and its address
  - `site-file` says which files are the site's own, and `code-reference` finds what Vite has no
    record of in a module's code
  - `lines-to-publish` is the code that an error gives for publishing a file
  - `sidecar` writes the types that tsc needs for files that aren't TypeScript, and `declared-kind`
    finds those that the site has already
  - `stage` copies the asset-store
- `site/` — what comes out: the site-model, and where everything is
  - `site-model` has its types, and `site` makes it, before any page is rendered
  - `routes` has the pages, redirects and not-found page that a site declares
  - `document` makes sitemap.xml, robots.txt, the feeds and the redirects' pages
  - `clash` refuses two things in one place
  - `address` is about the paths inside a site, and the prefix
  - `look-up` says what is at an address, for everything that asks, and `nearest` is the "did you
    mean" in an error
  - `source-link` says which page a link to a file means, and `page-address` puts each page's
    address on its `src`
- `page/` — making the HTML of one page
  - `prerender` makes it, and `render-slot` carries the site to whatever the page calls meanwhile
  - `page-tree` is the page as a tree of its HTML, which its text is written from
  - `transform` runs the site's own transforms and checks on a page, and turns an element into TSX
    and back for them
  - `written` notes what TSX and markdown make, with the file and line, and `jsx` is the JSX runtime
    that tells it
  - `explained` is an error that says where it was
- `browser/` — what's made for a reader's browser
  - `browser-export` finds the functions that go to the browser, and `browser-code` refuses what
    they can't import
  - `browser-entry` is the script that a `<PageScript>` loads, and `start-islands` is what that does
  - `island-attribute` is what the element around an island says
- `check/` — what's wrong with a site, that nothing else would notice
  - `check` has the list of checks, and makes one error of everything that they find
  - `check-address`, `check-stylesheet` and `check-feed` make sure that every address leads somewhere
  - `check-file-kind` stops the build at a file that Hardkopy doesn't know what to do with
  - `check-id` makes sure that the id in a link is on the page, and that no page has an id twice
  - `check-island` makes sure that every island has its starter on the page
  - `source-place` looks up where in the source a mistake comes from
- `build/` — running all of it
  - `build-site` has every step of a build, but for the one in `check-types`, which runs the site's
    own tsc first
  - `dev-server` does the same for one page at a time
  - `host` is the Vite server that loads the site's code, and `compile` has Vite make the scripts and
    stylesheets. Both use the Vite plugins in `plugin`
  - `own-react` has Hardkopy use the site's React
  - `write-site` is the only thing that writes `out/site/`, and `account` is what a build prints

## What a build does

`build()` in [../tooling/build.ts](../tooling/build.ts) has the site's own tsc check it. Every step
after that is in [build/build-site.ts](./build/build-site.ts), in order. `dev()` is the same compiler
in watch mode: each time that it's asked for a page, it makes both models and renders that page.
`prepare()` runs before either.
