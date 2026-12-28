/* The root declaration and the types it is built from. A consumer-project
   describes its site in one value and default-exports it from the module the
   bootstrap names; the tooling loads that module and reads the value.

   These signatures are the whole boundary — Hardkopy imports nothing from a
   consumer-project (rules.md) — so the field docs below are the reference. There
   are no separate API docs; go-to-definition is how you read them. */
import type { Root } from 'hast';
import type { FC, ReactNode } from 'react';
import type { Bundle } from '#hardkopy/declaration/bundle.ts';
import type { Feed } from '#hardkopy/declaration/feed.ts';

/** One route the site serves: the row the prerender phase renders. The body is
    the full page content (article chrome included), and prerender puts the site's
    layout around it. Metadata is opaque to Hardkopy: passed through to the layout
    untouched. */
export interface Page<Metadata> {
  /** The page module's own identity — the same line in every page module:
      `export const src = import.meta;` (the platform's module-identity
      object, as bundle() takes; never a path string). It says which file the page
      is, and that's how a link that names a file, in markdown or with routeTo,
      finds the page. The file can be in any folder, with any name. */
  src: ImportMeta;
  /** Route path: '/' or '/<segments>', no trailing slash. Hardkopy never works
      it out from the file's name or folder. A site that wants that can do it
      with withRoutesFromFiles (declaration/routes-from-files.ts).
      A route is a path inside the site, so it never has the site's prefix
      (BuildOptions.canonicalBase). */
  route: string;
  metadata: Metadata;
  body: FC;
  /** This page's own bundle — a typed import of its bundle module. Absent = the
      page ships nothing of its own; it still loads the site's bundle. */
  bundle?: Bundle;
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
    Hardkopy's. Never linkable: it has no route, and no row in sitemap.xml.
    Dev serves it for unknown paths. Preview doesn't, and has it at /404. */
export interface NotFoundPage<Metadata> {
  /** The module that the page is in, as on a Page. */
  src: ImportMeta;
  /** It can't have one. */
  route?: undefined;
  metadata: Metadata;
  body: FC;
  /** Its own bundle, as on a Page. */
  bundle?: Bundle;
}

/** What a transform or a check is told about the page that it's on. The not-found page has
    no route. */
export type AnyPage<Metadata> = Page<Metadata> | NotFoundPage<Metadata>;

/** Changes a page. It's given the whole page as a tree of its HTML, in a format called
    hast (https://github.com/syntax-tree/hast), and changes that tree. The functions
    in declaration/transform.tsx make transforms that don't need to know about the tree. */
export type Transform<Metadata = unknown> = (tree: Root, page: AnyPage<Metadata>) => void | Promise<void>;

/** Looks at a page and returns what's wrong with it, if anything is. The page is
    finished: every transform has run. */
export type Check<Metadata = unknown> = (
  tree: Root,
  page: AnyPage<Metadata>,
) => Problems | Promise<Problems>;

/** One thing that's wrong, or a list of them, or nothing. */
export type Problems = string | readonly string[] | undefined;

/** What a page's layout must emit for the bundles that the page loads: their
    scripts, and the stylesheets that they import. stylesheets is empty in dev,
    where styles arrive through the scripts. */
export interface BundleAssets {
  scripts: readonly string[];
  stylesheets: readonly string[];
}

/** The site's own function that writes the HTML around every page.
    Both asset lists empty means the page ships no JavaScript and no
    stylesheets. */
export type Layout<Metadata> = (body: ReactNode, metadata: Metadata, assets: BundleAssets) => ReactNode;

/** The root declaration: everything Hardkopy needs to compile the site. The
    default export of the module the bootstrap names (`sitemap:` in the tooling
    options). Single-question fields, cardinality visible in the types. */
export interface Sitemap<Metadata> {
  /** Every route the site serves, home included — the site IS this list. Nav
      and index derive from it in the consumer-project's code, never here. */
  pages: readonly Page<Metadata>[];
  layout: Layout<Metadata>;
  /** The site bundle, loaded by every page. Absent = the chrome ships nothing. */
  bundle?: Bundle;
  /** Every full address that the site is published at, with the folder that it's in,
      if it's in one: `['https://kopi.cloud', 'https://test.kopi.cloud']`. An
      address on a page that starts with one of these is checked like any other
      link to the site, whichever address the build is for. The one that a build is
      for (BuildOptions.canonicalBase) has to be here. */
  siteUrls?: readonly string[];
  /** The addresses that the site uses and this project doesn't build. "External"
      means built by something else, and not "on another website": a contact form's
      API is external, though it's on the site's own domain. The keys are for your
      own code to use:

        export const externalUrls = { contactApi: '/api/contact' };

        <form action={externalUrls.contactApi}>

      The build stops at an address on the site's own domain that it doesn't build
      and that isn't here. An address of another website can be here too, and
      doesn't have to be. Write each one as a page does, with the site's prefix if
      it has one, or as a full address.
      Keep it in a file of its own, because this file imports the pages that use
      it. */
  externalUrls?: Readonly<Record<string, string>>;
  /** Feeds the build derives beside sitemap.xml (declaration/feed.ts). Absent =
      none; declaring any requires BuildOptions.canonicalBase. */
  feeds?: readonly Feed[];
  /** Retired URLs, each answered by an emitted stub (see Redirect). */
  redirects?: readonly Redirect[];
  /** The unknown-route page, emitted as 404.html (see NotFoundPage). */
  notFound?: NotFoundPage<Metadata>;
  /** Functions of the site's own that change every page, the not-found page included, once
      it's rendered (declaration/transform.tsx). They run in this order, and each gets the
      page as the last one left it. Then the page is checked. Absent = none. */
  transforms?: readonly Transform<Metadata>[];
  /** The site's own checks. They run on every page, after the transforms and beside
      Hardkopy's checks, and the build stops if one finds something. Absent = none. */
  checks?: readonly Check<Metadata>[];
}
