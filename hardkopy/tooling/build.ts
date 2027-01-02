/* Compiles a site to a static artifact. The site's own tsc checks it first, and what
   comes after that is internal/build/build-site.ts. */
import { buildSite } from '#hardkopy/internal/build/build-site.ts';
import { checkTypes } from '#hardkopy/internal/build/check-types.ts';
import { generateSidecars } from '#hardkopy/internal/source/sidecar.ts';

export interface BuildOptions {
  /** Absolute path of the consumer-project's root — the Vite root; src/, out/ and
      public/ live under it (the folder convention, rules.md). */
  root: string;
  /** Root-relative module path of the site's sitemap (no leading slash),
      e.g. 'src/sitemap.tsx' — the module whose default export is the site's
      root declaration. A bootstrap reference: it is a string because it names
      the program's root, before the typed world exists (rules.md). */
  sitemap: string;
  /** The address the site is published at, e.g. 'https://kopi.cloud', or
      'https://shorn.github.io/hardkopy' for a site in a folder of its domain.
      Present = the build derives sitemap.xml, every declared route absolute
      against it, and any declared feeds. Absent = no sitemap.xml, and declared
      feeds are fatal — the deploy crawlers must not index omits it
      deliberately.
      The folder, '/hardkopy' above, is the site's prefix. The build puts it in
      front of every URL it writes, and refuses a typed URL that lacks it, so
      the output works at this address and at no other. A site with a prefix
      can't omit this option, and gives the same address to dev() and
      preview(). This also decides Vite's `base`, whatever vite.config says.
      It has to be one of the sitemap's siteUrls. */
  canonicalBase?: string;
  /** robots.txt content, e.g. 'User-agent: *\nDisallow:'. A per-deploy fact
      like canonicalBase — the do-not-index deploy declares disallow-all here.
      Present = the build emits it (trailing newline ensured) and, when
      canonicalBase is present, appends the derived absolute `Sitemap:` line —
      content carrying its own is fatal, as is an existing public/robots.txt
      (the file has one owner). Absent = no robots.txt, unless public/ ships
      one verbatim. */
  robots?: string;
}

export async function build(cfg: BuildOptions): Promise<void> {
  // tsc takes the types of .md, .css and image files from these. A script that doesn't call
  // prepare() first would otherwise have an error for each import of one.
  await generateSidecars(cfg.root);
  checkTypes(cfg.root);
  await buildSite(cfg);
}
