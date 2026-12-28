/* The model of a site: everything that it publishes, and where each thing is. A
   build makes one before it renders any page, and dev makes one each time that it's
   asked for a page (internal/site.ts). Code that runs while a page renders can ask it
   what is at an address (internal/look-up.ts).

   What a page links to is in its tree (internal/page-tree.ts), which exists once the
   page is rendered. byAddress says what each of those links leads to.

   The model is private to Hardkopy, so that it can change without breaking a site: a
   site declares itself in its sitemap, and nothing that it imports has these types in
   it. This file is only types. */
import type { Root } from 'hast';
import type { SourceFiles } from '#hardkopy/internal/source-files.ts';
import type { SourcePlace } from '#hardkopy/internal/source-place.ts';
import type { Written } from '#hardkopy/internal/written.ts';
import type { NotFoundPage, Page, Sitemap } from '#hardkopy/declaration/sitemap.ts';

export interface Site {
  /** Absolute path of the consumer-project's root. */
  root: string;
  /** What the site exports from src/sitemap.tsx. */
  sitemap: Sitemap<unknown>;
  /** The full address that the site is published at (BuildOptions). */
  canonicalBase: string | undefined;
  /** The part of that address that is in front of every URL
      (internal/address.ts). No address in the model has it. */
  prefix: string;
  /** Every full address that the site is published at. The first is the one that it's
      being built for. If the build isn't told, that's the website of the first of
      siteUrls, or a made-up one if there are none. */
  addresses: readonly [URL, ...URL[]];
  /** In the order that the site lists them. */
  pages: readonly SitePage[];
  notFound: SiteNotFoundPage | undefined;
  redirects: readonly SiteRedirect[];
  /** Everything else: images, public/, scripts, stylesheets and their fonts,
      sitemap.xml, robots.txt and the feeds. */
  files: readonly SiteFile[];
  /** Everything that a browser can ask for. An address that isn't here leads
      nowhere. */
  byAddress: ReadonlyMap<string, SiteItem>;
  source: SourceFiles;
  /** Whether the files that Vite compiled are among them. In dev they aren't. */
  hasCompiledFiles: boolean;
}

/** Something with an address, and so something that a link can lead to. */
export type SiteItem = SitePage | SiteRedirect | SiteFile;

/** What is known about everything that a site publishes. */
export interface Published {
  /** What it is, as an error names it, such as 'public/logo.svg'. */
  name: string;
  /** Where a browser finds it: a path inside the site, without the escapes that
      a URL can have in it, so '/café' and not '/caf%C3%A9'. */
  address: string | undefined;
  /** Its file, as a path in out/site/. The page /pricing has the file
      pricing.html. */
  file: string;
}

export interface SitePage extends Published {
  kind: 'page';
  address: string;
  /** The page's module, as a path from the root. */
  src: string;
  /** Every `.md` file that the module imports itself, as a path from the root. A link
      to one of them leads to this page. One that a component imports isn't here,
      because the component can be on any number of pages. */
  markdown: readonly string[];
  /** The page as the site wrote it in its sitemap. */
  declared: Page<unknown>;
}

/** The page for every address that the site doesn't have, so it has none of its
    own. */
export interface SiteNotFoundPage extends Published {
  address: undefined;
  src: string;
  markdown: readonly string[];
  declared: NotFoundPage<unknown>;
}

export interface SiteRedirect extends Published {
  kind: 'redirect';
  address: string;
  to: SitePage;
  content: Content;
}

export interface SiteFile extends Published {
  kind: 'file';
  origin: 'public' | 'image' | 'compiled' | 'document';
  address: string;
  content: Content;
}

/** A file's contents: its text, or the absolute path of the file that it's a copy
    of. */
export type Content = { text: string } | { copyOf: string };

/** A page with what rendering it adds. */
export type RenderedPage = (SitePage | SiteNotFoundPage) & {
  tree: Root;
  loads: Loads;
  islands: readonly MadeIsland[];
  markdownLinks: readonly MarkdownLink[];
  written: Written;
  /** What the site's transforms tried to change and couldn't. */
  unchanged: readonly Problem[];
  /** What was found to be wrong while the page was made (Render). */
  problems: readonly Problem[];
};

/** The addresses of what Vite makes for a page. In dev that's where Vite serves it. */
export interface Loads {
  /** The page's starters, and the scripts of its islands. */
  scripts: readonly string[];
  /** The ones that the site and the page list. */
  stylesheets: readonly string[];
}

/** An <Island> that was rendered for a page (build-library/island.tsx). */
export interface MadeIsland {
  /** The name of its function. */
  name: string;
  /** The address of its starter. */
  starter: string;
  /** What the <Island> was given, which is how to find where it's written. */
  given: object;
  /** What's wrong with it. It's the rest of a sentence about the island. */
  problem: string | undefined;
}

/** A link in markdown, so that a message about its address can say where to look for it. */
export interface MarkdownLink {
  /** What a message calls it, such as 'md link (./why.md) in src/home.md'. */
  name: string;
  href: string;
}

/** Something that is wrong, or that the author has to know about. */
export interface Problem {
  /** The thing that it's in: a page, by its route, or a file, or an option. */
  where: string;
  what: string;
  /** Where it comes from in the source. It's only there to help: a problem is one with or
      without it. */
  place?: SourcePlace | undefined;
}
