# Mechanical rules

Constraints the implementation must obey. Each rule states its because, what
it serves, and how it is enforced (or that it is judgment); enforcement
supersedes prose where the build can check a rule. The v1 rules were
re-derived one by one, not grandfathered.

- consumer-projects never import `internal/`
  - because: the interface is the four regions; the fence is only real if
    crossing it fails
  - serves: the region model; the author's interface-vs-internal demand
  - enforcement: structural — `exports` in Hardkopy's `/package.json` names
    only the four regions, so node, tsc and the bundler all refuse the import

- Hardkopy never imports the consumer-project
  - because: the boundary is call signatures — consumer-projects hand
    declarations over at the boundary; an import in the other direction
    couples the machinery to one consumer-project's internals
  - because: the declaration types live with Hardkopy, so the boundary is
    typechecked, not policed
  - noted: Hardkopy still assumes the layout convention (src/, out/,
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
    installed ([Site anatomy](../site-anatomy/) says when, and the fix)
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

- code and styles reach a browser only through a pack
  - because: the shipped bundles are the import graphs rooted in pack
    modules, one per level; nothing outside those graphs is bundled, and
    everything inside them is reference-checked
  - noted: `public/` still ships verbatim outside every declaration — the
    escape hatch, down to the favicon in kopi.cloud (the OG image rides the
    image pipeline); it shrinks, it is not fed
  - serves: content complete without JavaScript; a page ships only its
    lineage
  - enforcement: structural — bundle inputs are exactly the declared packs

- pack modules are inert at import time: they define and export, never run
  - because: the sitemap statically imports packs, so they load in node
    during build and dev — top-level browser effects would crash the host
    (the in-process node loader that imports the sitemap)
  - because: startup belongs to Hardkopy's emitted entry (`activate` runs
    there), so behavior stays a consequence of the declaration
  - serves: the pack mechanism; the emitted-entry model
  - enforcement: structural — a violating pack crashes at sitemap load with
    the module named

- one pack per module, declared with `pack(import.meta, …)` as its default
  export
  - because: the module's identity is the unit the bundler builds; two packs
    in one module would share one graph and one URL, silently merging what
    ships
  - serves: "a page ships only its lineage's declared packs"
  - enforcement: a pack that isn't its module's default export is refused as
    the sitemap loads (internal/host.ts), at build and in dev

- every page is a directory, and a directory is one page's identity: the
  page module exports the same line everywhere — `export const src =
  import.meta;` — and its sitemap row carries it
  - because: the filesystem is then the route namespace. A link names the
    target's source, so every native resolver — editor completion, md link
    resolution, rename refactoring — is a route checker while writing, and
    the build maps file → page → actual route, which is why a declared
    route override never breaks a link
  - because: two pages in one directory would make that mapping ambiguous
  - serves: references visible while writing; route derivation; the
    failure contract
  - enforcement: the route table (internal/routes.ts) refuses a missing
    src, a shared directory, a colliding route and an underivable route —
    at build, and on the dev server's next request

- a route is written without the site's prefix, and a typed URL with it. The
  prefix is the folder of its domain that a site is published in, such as
  `/hardkopy` ([Website lifecycle](../website-lifecycle/))
  - because: a route says where a page is within the site, and so do a redirect
    and a feed's path. All of them stay right when the site moves to another
    folder
  - because: a typed URL reaches the browser as it was typed. If the build added
    the prefix to it, the source would say one thing and the page another
  - serves: the failure contract
  - enforcement: the build refuses a typed URL that lacks the prefix, in
    markdown (internal/routes.ts) and in the attributes of a page's elements
    (internal/link-audit.ts)

- inside the typed world, references are never strings; bootstrap strings
  live only in the bootstrap
  - because: the typed program has native resolvers (tsc for modules and
    content, the pack constructor for shipped graphs); a string reference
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

- island names are unique per page lineage, and every emitted container is
  covered by a lineage pack
  - because: activation claims containers by `data-island` name across the
    whole document — a duplicate would double-activate, an uncovered
    container would silently never activate
  - serves: the island contract
  - enforcement: the prerender islands check, fatal both directions
    (upgrades v1's convention-only rule)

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
  (`sidecar/`, `bundle/`, `site/`)
  - because: a name differing between declaration and observable output
    makes users hunt for a thing that doesn't exist
  - serves: the compiler frame earning its keep
  - enforcement: none (judgment); check when a phase or dir is added
