/* The root declaration and the types it is built from. A consumer-project
   describes its site in one value and default-exports it from the module the
   bootstrap names; the tooling loads that module and reads the value.

   These signatures are the whole boundary — Hardkopy imports nothing from a
   consumer-project (rules.md) — so the field docs below are the reference. There
   are no separate API docs; go-to-definition is how you read them. */
import type { FC, ReactNode } from 'react';
import type { Feed } from '#hardkopy/declaration/feed.ts';
import type { Pack } from '#hardkopy/declaration/pack.ts';

/** One route the site serves: the row the prerender phase renders. The body is
    the full page content (article chrome included); the site's shell is applied
    uniformly by prerender. Metadata is opaque to Hardkopy: passed through to the
    site's own shell untouched. */
export interface Page<Metadata> {
  /** The page module's own identity — the same line in every page module:
      `export const src = import.meta;` (the platform's module-identity
      object, as pack() takes; never a path string). Its directory is the
      page's identity on disk: it is what routes derive from, what md links
      and routeTo resolve against, and two pages claiming one directory is
      fatal. */
  src: ImportMeta;
  /** Route path: '/' or '/<segments>', no trailing slash. Absent = derived
      from the page's directory relative to the sitemap's pageRoot. Present =
      this wins — files can still move without URLs changing, at the price of
      declaring it.
      A route is a path inside the site, so it never has the site's prefix
      (BuildOptions.canonicalBase). */
  route?: string;
  metadata: Metadata;
  body: FC;
  /** This page's own pack — a typed import of its pack module. Absent = the
      page ships nothing of its own; the site's pack still applies. */
  pack?: Pack;
}

/** One retired URL, answered with a meta-refresh stub: an ordinary page, so
    it is served like any other. The stub is excluded from sitemap.xml, and an
    internal link pointing at `from` fails the build — redirects serve stale
    inbound URLs from the outside world; the site's own links point at real
    routes. Both paths are inside the site, like a route, so neither has the
    site's prefix (BuildOptions.canonicalBase). */
export interface Redirect {
  /** The retired path, '/'-rooted; colliding with a declared route is fatal. */
  from: string;
  /** A declared route; anything else is fatal, with the nearest route named. */
  to: string;
}

/** The page for a URL the site does not have — emitted as 404.html. Making
    an unknown URL return it, with status 404, is the site's hosting and not
    Hardkopy's. Never linkable: it has no route, no src, and no row in
    sitemap.xml; dev and preview serve it for unknown paths. */
export interface NotFoundPage<Metadata> {
  metadata: Metadata;
  body: FC;
  /** Its own pack, as on a Page. */
  pack?: Pack;
}

/** What a page's shell must emit for its lineage's packs: the pack scripts, and
    the stylesheets those packs' graphs carry (a pack imports its styles; the
    bundler emits them). stylesheets is empty in dev, where styles arrive
    through the scripts. */
export interface PackAssets {
  scripts: readonly string[];
  stylesheets: readonly string[];
}

/** The site's shell: the uniform frame the prerender phase wraps every page in.
    Both asset lists empty means the page ships no JavaScript and no packaged
    styles. */
export type Shell<Metadata> = (body: ReactNode, metadata: Metadata, assets: PackAssets) => ReactNode;

/** The root declaration: everything Hardkopy needs to compile the site. The
    default export of the module the bootstrap names (`sitemap:` in the tooling
    options). Single-question fields, cardinality visible in the types. */
export interface Sitemap<Metadata> {
  /** Every route the site serves, home included — the site IS this list. Nav
      and index derive from it in the consumer-project's code, never here. */
  pages: readonly Page<Metadata>[];
  shell: Shell<Metadata>;
  /** The site pack, loaded by every page. Absent = the chrome ships nothing. */
  pack?: Pack;
  /** The directory routes derive from, as a URL — e.g.
      `new URL('./article/', import.meta.url).href` from the sitemap module.
      A page under it that declares no route gets its directory path as the
      route ('/' for pageRoot itself). Absent = every page declares its
      route. */
  pageRoot?: string;
  /** Feeds compose derives beside sitemap.xml (declaration/feed.ts). Absent =
      none; declaring any requires BuildOptions.canonicalBase. */
  feeds?: readonly Feed[];
  /** Retired URLs, each answered by an emitted stub (see Redirect). */
  redirects?: readonly Redirect[];
  /** The unknown-route page, emitted as 404.html (see NotFoundPage). */
  notFound?: NotFoundPage<Metadata>;
}
