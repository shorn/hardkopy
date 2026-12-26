/* Packs as the build addresses them, and the entry it synthesizes per pack.

   A pack declares what ships; what *starts* it is Hardkopy's business, not the
   consumer-project's, so no file in the consumer-project says "run this" — the
   build makes one. The entry is a virtual module, which is why nothing generated
   sits beside the source or gets committed.

   Its id is the pack's own path plus a query rather than a `\0`-prefixed name,
   for three reasons: the bundler's manifest keys it predictably, dev serves it
   at that same url, and a stack trace naming `src/pack.ts?hardkopy-entry`
   points somewhere real.

   No JSX and no React import here: this reads a loaded sitemap's data in plain
   node, without the host. */
import { relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizePath, type Plugin } from 'vite';
import type { Pack } from '#hardkopy/declaration/pack.ts';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';

/** Marks a pack's synthesized browser entry. `?query` rather than a `\0`
    virtual id so the id stays a real project path: the bundler's manifest keys
    it as `src/pack.ts?hardkopy-entry`, and dev serves it at that same url. */
const ENTRY_QUERY = '?hardkopy-entry';
/** Whether a module is the entry of a pack that starts something. */
export const isPackEntry = (id: string): boolean => id.endsWith(ENTRY_QUERY);
/** The bundle-input form, before the plugin resolves it to a project path. */
const ENTRY_PREFIX = 'hardkopy-entry:';

/** A pack as the build addresses it. */
export interface PackEntry {
  pack: Pack;
  /** Root-relative module path of the pack itself, e.g. 'src/pack.ts'. */
  module: string;
  /** Whether a browser entry is synthesized — i.e. the pack declares islands.
      A css-only pack is still bundled (for its stylesheets) but starts
      nothing, so no entry is emitted and its pages load no script for it. */
  emitsEntry: boolean;
  /** What the bundle phase passes as a rolldown input. */
  input: string;
  /** Where this input appears in the bundler's manifest. */
  manifestKey: string;
}

/** Locate a pack from the identity its constructor recorded. A url that is not
    a real file URL under the consumer-project's root is fatal here, with the pack
    named: there is no fallback — the build cannot bundle what it cannot find. */
export function packEntry(root: string, pack: Pack): PackEntry {
  let file: string;
  try {
    file = fileURLToPath(pack.url);
  } catch {
    throw new Error(
      `[bundle] pack identity is not a file URL: ${pack.url} — pack(import.meta, …) must run in a module loaded from disk`,
    );
  }
  const module = normalizePath(relative(root, file));
  if (module.startsWith('..')) {
    throw new Error(`[bundle] pack module lies outside the consumer-project's root: ${file}`);
  }
  const emitsEntry = Object.keys(pack.islands).length > 0;
  return {
    pack,
    module,
    emitsEntry,
    input: emitsEntry ? `${ENTRY_PREFIX}${module}` : resolve(root, module),
    manifestKey: emitsEntry ? `${module}${ENTRY_QUERY}` : module,
  };
}

/** The packs one page loads: the site's, then its own. Deduped by identity, so
    a page whose own pack IS the site pack loads it once. The page arrives as
    just its pack slot because the notFound page — a Page minus route and
    src — has a lineage too. */
export function lineagePacks<Metadata>(
  sitemap: Sitemap<Metadata>,
  page: { pack?: Pack | undefined },
): Pack[] {
  const lineage: Pack[] = [];
  for (const p of [sitemap.pack, page.pack]) {
    if (p && !lineage.some((seen) => seen.url === p.url)) lineage.push(p);
  }
  return lineage;
}

/** Every pack slot that the site fills, in declaration order. */
export const declaredPacks = <Metadata>(sitemap: Sitemap<Metadata>): Pack[] =>
  [sitemap.pack, ...sitemap.pages.map((page) => page.pack), sitemap.notFound?.pack].filter(
    (p) => p !== undefined,
  );

/** The site's packs, each once — the bundle phase's inputs. Several pages may
    reference one pack module. */
export function listPacks<Metadata>(sitemap: Sitemap<Metadata>): Pack[] {
  const packs: Pack[] = [];
  for (const p of declaredPacks(sitemap)) {
    if (!packs.some((seen) => seen.url === p.url)) packs.push(p);
  }
  return packs;
}

/** The synthesized entry, in full — kept apart from the plugin below so what
    an entry IS reads without reading resolveId/load wiring. It imports
    activate by file path, because the entry counts as a module of the
    consumer-project, and `#hardkopy/` names resolve only inside Hardkopy. */
function packEntrySource(module: string): string {
  const activateFile = fileURLToPath(import.meta.resolve('#hardkopy/browser/activate.ts'));
  return (
    `import { activate } from ${JSON.stringify(normalizePath(activateFile))};\n` +
    `import pack from '/${module}';\n` +
    `activate(pack.islands);\n`
  );
}

/** Serves the synthesized entries to the bundler and to dev alike. */
export function packEntryPlugin(root: string): Plugin {
  const rootDir = normalizePath(root);
  const idFor = (module: string): string => `${rootDir}/${module}${ENTRY_QUERY}`;
  return {
    name: 'hardkopy-pack-entry',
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
      return packEntrySource(module);
    },
  };
}

/** Where dev serves a pack's entry, as a path inside the site — the same id the
    bundle keys on. */
export function packEntryUrl(entry: PackEntry): string {
  return entry.emitsEntry ? `/${entry.module}${ENTRY_QUERY}` : `/${entry.module}`;
}
