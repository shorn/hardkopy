/* Compiles a site to a static artifact. Three phases, in this order because
   each needs the one before:
   - bundle — every pack the sitemap declares, into out/bundle/ as one
     multi-input Vite build, so shared modules split into common chunks
   - prerender — every page, with each pack resolved to its hashed bundle path
   - compose — packs, pages and public/ assembled into out/site/

   The sitemap loads first: it declares the routes, and by importing them, the
   packs to bundle.

   No JSX in this file. The tests run this source on bare node, which strips
   types and cannot compile JSX; the prerender machinery is JSX and runs
   inside the host instead. */
import { resolve } from 'node:path';
import { createHighlighter } from 'shiki';
import type { Feed } from '#hardkopy/declaration/feed.ts';
import { prefixOf } from '#hardkopy/internal/address.ts';
import { bundlePacks } from '#hardkopy/internal/bundle.ts';
import { compose } from '#hardkopy/internal/compose.ts';
import { listPacks, packEntry } from '#hardkopy/internal/entries.ts';
import { createHost, loadPrerender, loadSitemap } from '#hardkopy/internal/host.ts';
import { imageModulesPlugin, type ImageCollection } from '#hardkopy/internal/image-modules.ts';
import { buildRoutes, type RouteTable } from '#hardkopy/internal/routes.ts';
import type { HighlightFn } from '#hardkopy/build-library/highlight.ts';
import type { RenderedPage, ResolvedPack } from '#hardkopy/internal/prerender.tsx';

/** The consumer-project's syntax-highlighting choice: a property, not a
    mechanism. Typed with the verbs it parameterizes. */
export interface HighlightPolicy {
  theme: string;
  langs: readonly string[];
}

export interface BuildOptions {
  /** Absolute path of the consumer-project's root — the Vite root; src/, out/ and
      public/ live under it (the layout convention, rules.md). */
  root: string;
  /** The theme and languages for highlighting code. Only a consumer-project whose
      components call useHighlight (build-library/highlight.ts) needs this, and its
      build fails without it. */
  highlight?: HighlightPolicy;
  /** Root-relative module path of the site's sitemap (no leading slash),
      e.g. 'src/sitemap.tsx' — the module whose default export is the site's
      root declaration. A bootstrap reference: it is a string because it names
      the program's root, before the typed world exists (rules.md). */
  sitemap: string;
  /** The address the site is published at, e.g. 'https://kopi.cloud', or
      'https://shorn.github.io/hardkopy' for a site in a folder of its domain.
      Present = compose derives sitemap.xml, every declared route absolute
      against it, and any declared feeds. Absent = no sitemap.xml, and declared
      feeds are fatal — the deploy crawlers must not index omits it
      deliberately.
      The folder, '/hardkopy' above, is the site's prefix. The build puts it in
      front of every URL it writes, and refuses a typed URL that lacks it, so
      the output works at this address and at no other. A site with a prefix
      can't omit this option, and gives the same address to dev() and
      preview(). This also decides Vite's `base`, whatever vite.config says. */
  canonicalBase?: string;
  /** robots.txt content, e.g. 'User-agent: *\nDisallow:'. A per-deploy fact
      like canonicalBase — the do-not-index deploy declares disallow-all here.
      Present = compose emits it (trailing newline ensured) and, when
      canonicalBase is present, appends the derived absolute `Sitemap:` line —
      content carrying its own is fatal, as is an existing public/robots.txt
      (the file has one owner). Absent = no robots.txt, unless public/ ships
      one verbatim. */
  robots?: string;
}

/** A policy as the synchronous function prerender needs. codeToHtml is
    synchronous once the createHighlighter await resolves. Disposal is the
    caller's: build disposes after its one pass, dev keeps one per session.
    Without a policy the function throws when a page calls it, so a site that
    highlights nothing never pays for a highlighter. */
export async function createHighlight(
  policy: HighlightPolicy | undefined,
): Promise<{ highlight: HighlightFn; dispose: () => void }> {
  if (policy === undefined) return { highlight: refuseToHighlight, dispose: () => {} };
  const highlighter = await createHighlighter({
    themes: [policy.theme],
    langs: [...policy.langs],
  });
  return {
    highlight: (code, lang) => highlighter.codeToHtml(code, { lang, theme: policy.theme }),
    dispose: () => highlighter.dispose(),
  };
}

const refuseToHighlight: HighlightFn = (_code, lang) => {
  throw new Error(
    `[prerender] a page highlights "${lang}" code, but the site sets no highlight policy — ` +
      `pass one to build() and dev(), e.g. highlight: { theme: 'github-light', langs: ['${lang}'] }`,
  );
};

export async function build(cfg: BuildOptions): Promise<void> {
  // The host is created BEFORE the bundle (the sitemap declares the packs to
  // bundle), and creating it sets NODE_ENV=development when unset (vite
  // 8.4.6) — which would silently switch the client build to development
  // React (~2x bundle, jsxDEV). Pin production first, exactly as `vite build`
  // itself would when NODE_ENV is unset; an explicitly set NODE_ENV still wins,
  // and warnOfDevelopmentScripts says what that does.
  process.env['NODE_ENV'] ??= 'production';
  const prefix = prefixOf(cfg.canonicalBase);
  const bundleDir = resolve(cfg.root, 'out', 'bundle');
  const siteDir = resolve(cfg.root, 'out', 'site');

  const { packs, ...site } = await compileSite(cfg, prefix, bundleDir);
  await compose({
    ...site,
    root: cfg.root,
    bundleDir,
    siteDir,
    canonicalBase: cfg.canonicalBase,
    robots: cfg.robots,
  });
  // A pack that starts nothing has no script, and is its stylesheets.
  const shipped = [...packs.values()].flatMap((r) => (r.script === null ? r.stylesheets : [r.script]));
  console.log(`\nBuilt ${site.pages.length} pages. Packs: ${[...new Set(shipped)].join(', ') || 'none'}`);
  warnOfDevelopmentScripts(packs);
}

/** Comes last, where it gets seen, because the site itself shows nothing: it
    works, and is slow. */
function warnOfDevelopmentScripts(packs: ReadonlyMap<string, ResolvedPack>): void {
  const nodeEnv = process.env['NODE_ENV'];
  const hasScripts = [...packs.values()].some((r) => r.script !== null);
  if (nodeEnv === 'production' || !hasScripts) return;
  console.warn(
    `[bundle] NODE_ENV is "${nodeEnv}", so the scripts have the development version of React and other packages, which is about twice the size. To publish the site, build it with NODE_ENV unset.`,
  );
}

/** The bundle and prerender phases — everything compose needs. One host and
    one highlighter for the whole run, both closed before this returns. */
async function compileSite(
  cfg: BuildOptions,
  prefix: string,
  bundleDir: string,
): Promise<{
  pages: RenderedPage[];
  notFound: RenderedPage | null;
  packs: Map<string, ResolvedPack>;
  feeds: readonly Feed[];
  routes: RouteTable<unknown>;
  images: ImageCollection;
  isAsset: (file: string) => boolean;
}> {
  // One image collection per run: the plugin fills it from whichever Vite
  // instance meets an image module (internal/image-modules.ts), compose
  // drains it into the artifact.
  const images: ImageCollection = new Map();
  const imagePlugin = imageModulesPlugin(cfg.root, images, prefix);
  const host = await createHost(cfg.root, prefix, 'warn', [imagePlugin]);
  try {
    const sitemap = await loadSitemap(host, cfg.sitemap);
    const routes = buildRoutes(sitemap, cfg.root, prefix);
    const entries = listPacks(sitemap).map((p) => packEntry(cfg.root, p));
    const packs = await bundlePacks(cfg.root, bundleDir, entries, prefix, [imagePlugin]);

    const { prerenderPage, prerenderNotFound } = await loadPrerender(host);
    const { highlight, dispose } = await createHighlight(cfg.highlight);
    try {
      const opts = { highlight, resolvePack: resolverFor(packs), routes };
      const pages = routes.entries.map((entry) => prerenderPage(sitemap, entry, opts));
      const notFound = prerenderNotFound(sitemap, opts);
      return {
        pages,
        notFound,
        packs,
        feeds: sitemap.feeds ?? [],
        routes,
        images,
        isAsset: host.config.assetsInclude,
      };
    } finally {
      dispose();
    }
  } finally {
    await host.close();
  }
}

const resolverFor =
  (packs: Map<string, ResolvedPack>) =>
  (pack: { url: string }): ResolvedPack => {
    const resolved = packs.get(pack.url);
    if (!resolved) throw new Error(`[prerender] pack not in bundle manifest: ${pack.url}`);
    return resolved;
  };
