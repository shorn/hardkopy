# Mechanical rules

Constraints the implementation must obey. Each rule states its because, what
it serves, and how it is enforced (or that it is judgment); enforcement
supersedes prose where the build can check a rule. The v1 rules were
re-derived one by one, not grandfathered.

- consumer-projects never import `internal/`
  - because: the interface is the other regions; the fence is only real if
    crossing it fails
  - serves: the region model; the author's interface-vs-internal demand
  - enforcement: structural — `exports` in Hardkopy's `/package.json` names
    only the regions of the interface, so node, tsc and the bundler all refuse the import

- Hardkopy never imports the consumer-project
  - because: the boundary is call signatures — consumer-projects hand
    declarations over at the boundary; an import in the other direction
    couples the machinery to one consumer-project's internals
  - because: the declaration types live with Hardkopy, so the boundary is
    typechecked, not policed
  - noted: Hardkopy still assumes the folder convention (src/, out/,
    public/); paths arrive as options, never as imports
  - serves: the boundary; the multi-site vision
  - enforcement: structural — a consumer-project is a package of its own, and
    nothing in Hardkopy's `/package.json` names one

- a consumer-project gets Hardkopy as a package, and npm compiles that package
  from Hardkopy's git repo
  - because: Hardkopy and the consumer-project are then compiled apart, so
    neither one's compiler settings affect the other
  - because: a consumer-project names a branch, tag or commit of the repo, so a
    change to Hardkopy reaches it without being published anywhere
  - noted: `version` in Hardkopy's `/package.json` stays at `0.0.0`. Git already
    names the code, and a number kept by hand goes wrong across commits,
    branches and forks. The price is that npm can leave an old Hardkopy
    installed ([Site anatomy](../site-anatomy/site-anatomy.md) says when, and the fix)
  - serves: the boundary; the multi-site vision
  - enforcement: none (structural fact)

- a package that only Hardkopy's tests or lint use is listed in
  `hardkopy/package.json`, and never in the `package.json` at the top of the repo
  - because: npm compiles Hardkopy on the machine of whoever installs it, and
    first installs everything that the one at the top lists. The consumer-project
    would download tools it never runs, and couldn't install Hardkopy when one of
    them can't be installed
  - noted: Hardkopy's source must not import such a package. The compile works for
    a developer of Hardkopy, who has the tools, and fails for somebody who installs
    it. Running `npm ci` at the top of a fresh clone, and nothing in `hardkopy/`,
    shows that
  - serves: the boundary; the multi-site vision
  - enforcement: none (judgment)

- code and styles reach a browser only because a page says so: with an island, a
  `<PageScript>` or a list of stylesheets
  - because: whoever reads the page then knows what runs in the browser, and when. The
    build never adds a script by itself, so a page without an island has none
  - noted: `public/` still ships verbatim outside every declaration — the
    escape hatch, down to the favicon in kopi.cloud (the OG image rides the
    image pipeline); it shrinks, it is not fed
  - serves: content complete without JavaScript; a page has only what it asked for
  - enforcement: structural — the build gives Vite the files that the pages name, and
    nothing else. internal/check/check-island.ts refuses a page with an island and without the
    script that starts it

- a file with a `browserFunction` defines and exports, and does nothing while it loads
  - because: the page imports the function to name it, so the build loads the file too.
    `document` doesn't exist there
  - serves: the page names its browser code with an import
  - enforcement: structural — the build stops if such a file uses `document` as it loads

- a `browserFunction` is exported, and in another file than the page
  - because: the browser finds the function by the name that its file exports it by
  - because: a page's file has everything that the build needs, and all of it would go to
    the reader. So browser code can't import a page either
  - serves: a page ships only its islands' code
  - enforcement: internal/browser/browser-export.ts refuses a function that isn't exported, or that's
    in a page's file. internal/browser/browser-code.ts refuses browser code that imports
    a page's file

- a browser recognises a thing by its name, and uses its address only to download it
  - because: a name says what something is, and an address says where it is. The same script
    can come from another address: dev adds a query to it after an edit, and so can a host
  - so an island names the starter that it belongs to, and the starter's script has the same
    name in it. The name is made from the file that the starter is in and the name that the
    file exports it by, which is how an island's function is found too
  - serves: dev and the published site behave the same
  - enforcement: a test that changes the addresses of a page's scripts

- browser code doesn't import node's modules, or a region of Hardkopy that only works in
  the build
  - because: Vite would put an empty module in the place of a module of node's, and the
    mistake would only show in a reader's browser
  - serves: the failure contract
  - enforcement: internal/browser/browser-code.ts

- every page says which file it is and what its route is. The page module exports
  the same line everywhere — `export const src = import.meta;` — and its sitemap
  row carries that and the route
  - because: a link names the target's source, so every native resolver — editor
    completion, md link resolution, rename refactoring — is a route checker while
    writing, and the build maps file → page → route, which is why changing a
    route never breaks a link
  - serves: references visible while writing; the failure contract
  - enforcement: tsc, and internal/site/routes.ts refuses a page without a src or a
    route — at build, and on the dev server's next request

- Hardkopy works nothing out from what a page's file is called or which folder
  it's in. A convention that a site wants is a function that the site calls, such
  as `withRoutesFromFiles` in `declaration/routes-from-files.ts`
  - because: something that happens because of a name, without being asked for, is
    a surprise. A function call can be seen, and replaced by another one
  - because: a rule about names or folders is a restriction on every site, also on
    the ones that have no use for it
  - serves: the site IS its list of pages
  - enforcement: none (judgment)

- a link that names a file has to mean one page. That's the page whose file it is, or
  the page that imports it if it's a `.md` file. A link can't name a folder
  - because: if more than one page could be meant, picking one would publish a link
    to the wrong page without a word
  - because: only the page's own imports count. A component can import a `.md` file
    too, and then the file can be on any number of pages
  - serves: the failure contract
  - enforcement: internal/site/source-link.ts answers it for `routeTo` and for markdown, and
    refuses the link, naming the pages that it could mean

- no two things that a site publishes have the same address, or end up as the
  same file in `out/site/`. Two names that differ only in capitals count as the
  same, and so do two that differ only in whether an accent is a character of its
  own, and a file and a folder with one name
  - because: one of them would silently replace the other
  - because: Windows and macOS treat `About.html` and `about.html` as one file. A
    site that has both would build on one machine and lose a page on another
  - serves: the failure contract
  - enforcement: internal/site/clash.ts refuses the site and names both things — at
    build, and on the dev server's next request

- only internal/build/write-site.ts writes to `out/site/`. It's given the finished list
  of files, and decides nothing
  - because: a build that's refused has to leave the last good site as it was. So
    anything that can go wrong with a file comes before the first change to that
    folder, and copying the file is part of that: the whole site is written to
    `out/site-next/` first
  - serves: the failure contract
  - enforcement: none (judgment); the tests refuse a site at each step, and look at
    what is left in `out/site/`

- a route is written without the site's prefix, and a typed URL with it. The
  prefix is the folder of its domain that a site is published in, such as
  `/hardkopy` ([Website lifecycle](../website-lifecycle/website-lifecycle.md))
  - because: a route says where a page is within the site, and so do a redirect
    and a feed's path. All of them stay right when the site moves to another
    folder
  - because: a typed URL reaches the browser as it was typed. If the build added
    the prefix to it, the source would say one thing and the page another
  - serves: the failure contract
  - enforcement: the build refuses a typed URL that lacks the prefix, wherever it
    is (internal/site/look-up.ts)

- every address that a site uses on its own domain is either on the site or in the
  sitemap's `externalUrls`, the list of what it uses and doesn't build
  - because: a broken link, image or stylesheet shows nothing until a reader meets
    it, and nobody else tells the author
  - noted: an address on another website only has to be well formed. Checking more
    would need the internet, and a build could then fail because of somebody
    else's website
  - noted: a page can't have a `<base href>`, because the build would have to work out
    every address on the page from there
  - serves: the failure contract
  - enforcement: internal/check/check.ts has the list of checks. The ones about addresses ask
    internal/site/look-up.ts what is at an address, and nothing else answers that

- a site lists every address that it's published at, in the sitemap's `siteUrls`,
  and the build stops if the one that it's for isn't there
  - because: a full link to one of them, such as `https://kopi.cloud/pricing`, is
    checked by every build. If only the build for kopi.cloud checked it, a broken
    one would pass on the test site and then stop the production build
  - serves: the failure contract
  - enforcement: internal/check/check.ts

- inside the typed world, references are never strings; bootstrap strings
  live only in the bootstrap
  - because: the typed program has native resolvers (tsc for modules and
    content, and `import.meta` for a page's or a function's own file); a string reference
    there is an unchecked reference
  - because: the bootstrap runs before the typed world exists, so its
    references are necessarily strings — corralled in one named ring, each
    fatal at first load
  - noted: the asset-store location in `script/prepare.ts` is a bootstrap
    reference (prepare reads it pre-typed-world); an absent store is fatal
    at stage
  - serves: references visible while writing, fatal at build
  - enforcement: none (judgment); the bootstrap ring is the reviewable
    exception list

- sidecars are per-file, never a wildcard module declaration
  - because: a `declare module '*.md'` matches import strings without
    checking the disk, so a typo'd path would silently typecheck; a per-file
    sidecar makes the type checker verify existence
  - serves: the failure contract
  - enforcement: the generate phase's only mode of operation

- generated files self-identify: first line matches
  `// Code generated .* DO NOT EDIT.`
  - because: derived files still get opened; tooling and humans need to
    sort source-of-truth from artifact from the file itself
  - serves: ownership legible from the file
  - enforcement: the generate phase emits the line

- `src/site.ts` imports only what node itself can load
  - because: node runs `script/build.ts` and `script/dev.ts` directly, with
    no bundler, and both import `src/site.ts`. Node strips TypeScript types
    but cannot load a `.tsx` file.
  - noted: its values are typed structurally where scripts pass them to
    verbs, so the constraint costs no checking
  - serves: the verbs
  - enforcement: structural — a violating site.ts crashes the node-run
    scripts that import it

- node-run tooling files contain no JSX
  - because: the tests run the tooling's source on node directly, which strips
    types without transforming syntax; JSX needs transformation
  - noted: a consumer-project runs the compiled copy, where JSX would work
  - serves: tests that run the source as it is now
  - enforcement: structural — node throws at first run

- alias imports carry real filenames with extensions (`#src/site.ts`)
  - because: imports-map targets get node's strict resolution — one form
    resolving identically in node, tsc and the bundler — and references
    here aren't always code (`.md`, `.css`): the extension says which kind
  - noted: an import of Hardkopy has no extension (`hardkopy/tooling/build`),
    because it names an entry in Hardkopy's `exports` and not a file
  - serves: a reference resolves the same way for every consumer
  - enforcement: structural — strict resolution fails without them

- imports are aliased or unit-local: `#` aliases cross trees, `./` reaches
  only same-directory-or-below, `..` never appears
  - because: a unit must move without editing its contents (`..` couples a
    file to its ancestors), and the alias names the tree it crosses into
  - serves: references; article-as-unit anatomy
  - enforcement: eslint parent-import bans

- `src/` never imports tooling: no `hardkopy/tooling/*`; `script/` is never
  imported from `src/` (no alias exists for it)
  - because: tooling runs the program; the program running its tooling is a
    layering inversion
  - serves: the lifecycle direction
  - enforcement: an eslint rule in the consumer-project's own config

- declaration files are data: object literals and typed constructors;
  functions are imported, not defined there
  - because: a declaration readable as data skims as the site's table of
    contents; the moment it computes, it must be executed to be read
  - noted: the same argument reaches options and policies, where the reader is
    a caller rather than an author —
    [interface-design-guide.md](https://github.com/shorn/hardkopy/blob/main/hardkopy/doc/code/interface-design-guide.md)
  - serves: the sitemap as the site's readable map
  - enforcement: none (judgment); revisit if it rots

- names that surface in output are the declared names, verbatim: phase
  names prefix diagnostics; `out/` dirs are named for their contents
  (`sidecar/`, `compiled/`, `site/`)
  - because: a name differing between declaration and observable output
    makes users hunt for a thing that doesn't exist
  - serves: the compiler frame earning its keep
  - enforcement: none (judgment); check when a phase or dir is added
