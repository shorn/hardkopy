/* Bundles as the build addresses them, and the entry it synthesizes per bundle.

   A bundle declares what ships; what *starts* it is Hardkopy's business, not the
   consumer-project's, so no file in the consumer-project says "run this" — the
   build makes one. The entry is a virtual module, which is why nothing generated
   sits beside the source or gets committed.

   Its id is the bundle's own path plus a query rather than a `\0`-prefixed name,
   for three reasons: Vite's manifest keys it predictably, dev serves it
   at that same url, and a stack trace naming `src/bundle.ts?hardkopy-entry`
   points somewhere real.

   No JSX and no React import here: this reads a loaded sitemap's data in plain
   node, without the host. */
import { relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizePath, type Plugin } from 'vite';
import type { Bundle } from '#hardkopy/declaration/bundle.ts';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';

/** Marks a bundle's synthesized browser entry. `?query` rather than a `\0`
    virtual id so the id stays a real project path: Vite's manifest keys
    it as `src/bundle.ts?hardkopy-entry`, and dev serves it at that same url. */
const ENTRY_QUERY = '?hardkopy-entry';
/** What Vite is given as an input, before the plugin resolves it to a project
    path. */
const ENTRY_PREFIX = 'hardkopy-entry:';

/** A bundle as the build addresses it. */
export interface BundleEntry {
  bundle: Bundle;
  /** Root-relative module path of the bundle itself, e.g. 'src/bundle.ts'. */
  module: string;
  /** Whether a browser entry is synthesized — i.e. the bundle declares islands.
      A css-only bundle is still compiled (for its stylesheets) but starts
      nothing, so no entry is emitted and its pages load no script for it. */
  emitsEntry: boolean;
  /** What the compile phase passes as a rolldown input. */
  input: string;
  /** Where this input appears in Vite's manifest. */
  manifestKey: string;
}

/** Locate a bundle from the identity its constructor recorded. A url that is not
    a real file URL under the consumer-project's root is fatal here, with the bundle
    named: there is no fallback — the build cannot compile what it cannot find. */
export function bundleEntry(root: string, bundle: Bundle): BundleEntry {
  let file: string;
  try {
    file = fileURLToPath(bundle.url);
  } catch {
    throw new Error(
      `[compile] bundle identity is not a file URL: ${bundle.url} — bundle(import.meta, …) must run in a module loaded from disk`,
    );
  }
  const module = normalizePath(relative(root, file));
  if (module.startsWith('..')) {
    throw new Error(`[compile] bundle module lies outside the consumer-project's root: ${file}`);
  }
  const emitsEntry = Object.keys(bundle.islands).length > 0;
  return {
    bundle,
    module,
    emitsEntry,
    input: emitsEntry ? `${ENTRY_PREFIX}${module}` : resolve(root, module),
    manifestKey: emitsEntry ? `${module}${ENTRY_QUERY}` : module,
  };
}

/** The bundles one page loads: the site's, then its own. Deduped by identity, so
    a page whose own bundle IS the site bundle loads it once. The page arrives as
    just its bundle slot because the notFound page — a Page minus route — loads
    bundles too. */
export function bundlesOf<Metadata>(
  sitemap: Sitemap<Metadata>,
  page: { bundle?: Bundle | undefined },
): Bundle[] {
  return distinct([sitemap.bundle, page.bundle]);
}

/** Every bundle the site declares — the compile phase's inputs. Deduped: several
    pages may reference one bundle module. */
export function listBundles<Metadata>(sitemap: Sitemap<Metadata>): Bundle[] {
  return distinct([sitemap.bundle, ...sitemap.pages.map((page) => page.bundle), sitemap.notFound?.bundle]);
}

/** Without the absent ones, and with each bundle once. */
const distinct = (bundles: readonly (Bundle | undefined)[]): Bundle[] =>
  [...new Map(bundles.filter((bundle) => bundle !== undefined).map((bundle) => [bundle.url, bundle])).values()];

/** The synthesized entry, in full — kept apart from the plugin below so what
    an entry IS reads without reading resolveId/load wiring. It imports
    activate by file path, because the entry counts as a module of the
    consumer-project, and `#hardkopy/` names resolve only inside Hardkopy. */
function bundleEntrySource(module: string): string {
  const activateFile = fileURLToPath(import.meta.resolve('#hardkopy/browser/activate.ts'));
  return (
    `import { activate } from ${JSON.stringify(normalizePath(activateFile))};\n` +
    `import bundle from '/${module}';\n` +
    `activate(bundle.islands);\n`
  );
}

/** Serves the synthesized entries to the build and to dev alike. */
export function bundleEntryPlugin(root: string): Plugin {
  const rootDir = normalizePath(root);
  const idFor = (module: string): string => `${rootDir}/${module}${ENTRY_QUERY}`;
  return {
    name: 'hardkopy-bundle-entry',
    resolveId(source) {
      if (source.startsWith(ENTRY_PREFIX)) return idFor(source.slice(ENTRY_PREFIX.length));
      if (!source.endsWith(ENTRY_QUERY)) return null;
      // dev requests arrive as the root-relative url the page's <script> carries
      const path = normalizePath(source.slice(0, -ENTRY_QUERY.length));
      const module = path.startsWith(`${rootDir}/`)
        ? path.slice(rootDir.length + 1)
        : path.replace(/^\/+/, '');
      return idFor(module);
    },
    load(id) {
      if (!id.endsWith(ENTRY_QUERY)) return null;
      const module = normalizePath(id.slice(0, -ENTRY_QUERY.length)).slice(rootDir.length + 1);
      return bundleEntrySource(module);
    },
  };
}

/** Where dev serves a bundle's entry, as a path inside the site — the same id the
    manifest has. */
export function bundleEntryUrl(entry: BundleEntry): string {
  return entry.emitsEntry ? `/${entry.module}${ENTRY_QUERY}` : `/${entry.module}`;
}
