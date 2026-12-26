/* Compiles every declared pack into the bundle dir, as one multi-input build
   so shared modules land in common chunks rather than in each pack.

   What gets used as a pack's input depends on whether it declares islands:
   - with islands — its synthesized entry (internal/entries.ts), so something
     calls activate
   - css-only — the pack module itself, so its stylesheets are still emitted
     even though nothing starts

   The bundler writes a manifest of its own. That is machinery for resolving
   hashed paths here, never part of the artifact — compose drops it.
   `rolldownOptions` is the Vite 8 key; `rollupOptions` is a deprecated
   alias. */
import { mkdir, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { build as viteBuild, type Plugin } from 'vite';
import { buildOnlyCheckPlugin } from '#hardkopy/internal/build-only-check.ts';
import { assertCssRefsResolve } from '#hardkopy/internal/css-refs.ts';
import { packEntryPlugin, type PackEntry } from '#hardkopy/internal/entries.ts';
import type { ResolvedPack } from '#hardkopy/internal/prerender.tsx';

interface ManifestChunk {
  file: string;
  css?: string[];
  imports?: string[];
  dynamicImports?: string[];
}

export async function bundlePacks(
  root: string,
  bundleDir: string,
  entries: readonly PackEntry[],
  prefix = '',
  plugins: readonly Plugin[] = [],
): Promise<Map<string, ResolvedPack>> {
  if (entries.length === 0) {
    // No packs declared: nothing to bundle, but compose still copies bundleDir
    // — leave it empty rather than stale.
    await rm(bundleDir, { recursive: true, force: true });
    await mkdir(bundleDir, { recursive: true });
    return new Map();
  }
  await viteBuild({
    root,
    // What Vite puts in front of the URLs it writes into css and scripts. The
    // host has the same one (internal/host.ts).
    base: `${prefix}/`,
    logLevel: 'warn',
    plugins: [packEntryPlugin(root), buildOnlyCheckPlugin(root), ...plugins],
    // Always the consumer-project's own React. A consumer-project that links to a
    // local Hardkopy folder can also reach the copy of React installed in that
    // folder, and React breaks when one page mixes two copies.
    resolve: { dedupe: ['react', 'react-dom'] },
    build: {
      outDir: bundleDir,
      emptyOutDir: true,
      // public/ is served verbatim, not a bundle artefact: compose copies it.
      copyPublicDir: false,
      manifest: true,
      rolldownOptions: { input: entries.map((e) => e.input) },
    },
  });
  const manifest = JSON.parse(
    await readFile(join(bundleDir, '.vite', 'manifest.json'), 'utf8'),
  ) as Record<string, ManifestChunk>;
  const resolved = resolvePacks(manifest, entries, prefix);
  await deleteUnloadedScripts(bundleDir, manifest, entries);
  await assertCssRefsResolve(bundleDir, prefix);
  return resolved;
}

/** Deletes the scripts of the packs without islands. No page loads them, because such
    a pack is only there for its styles. But the bundler makes them all the same, and
    they have the code of everything that the pack imports. That can be a page with
    the text of a draft. */
async function deleteUnloadedScripts(
  bundleDir: string,
  manifest: Record<string, ManifestChunk>,
  entries: readonly PackEntry[],
): Promise<void> {
  const loaded = chunksOf(manifest, entries.filter((entry) => entry.emitsEntry));
  for (const key of chunksOf(manifest, entries.filter((entry) => !entry.emitsEntry))) {
    const file = manifest[key]?.file;
    if (file === undefined || loaded.has(key)) continue;
    await rm(join(bundleDir, file), { force: true });
    // it has the text as well
    await rm(join(bundleDir, `${file}.map`), { force: true });
  }
}

/** The manifest's keys of every script that these packs load, at once or later. */
function chunksOf(
  manifest: Record<string, ManifestChunk>,
  entries: readonly PackEntry[],
): Set<string> {
  // a Set gives out what is added while it is being walked
  const keys = new Set(entries.map((entry) => entry.manifestKey));
  for (const key of keys) {
    const { imports = [], dynamicImports = [] } = manifest[key] ?? {};
    for (const next of [...imports, ...dynamicImports]) keys.add(next);
  }
  return keys;
}

/** Each pack's emitted script and stylesheets, read off the manifest. A pack
    the bundler did not emit a row for is fatal: the prerender phase would
    otherwise resolve it to nothing and the page would silently ship no JS. */
function resolvePacks(
  manifest: Record<string, ManifestChunk>,
  entries: readonly PackEntry[],
  prefix: string,
): Map<string, ResolvedPack> {
  const resolved = new Map<string, ResolvedPack>();
  for (const entry of entries) {
    const chunk = manifest[entry.manifestKey];
    if (!chunk) throw new Error(`[bundle] pack not found in bundle manifest: ${entry.manifestKey}`);
    resolved.set(entry.pack.url, {
      script: entry.emitsEntry ? `${prefix}/${chunk.file}` : null,
      stylesheets: collectCss(manifest, entry.manifestKey).map((c) => `${prefix}/${c}`),
    });
  }
  return resolved;
}

/* An entry's stylesheets are its own PLUS those of every chunk it imports,
   recursively: the manifest attaches a shared (code-split) chunk's css to that
   chunk's own row only, so reading just the entry row silently drops styles a
   shared module carries (Vite's backend-integration contract requires this
   walk; vite 8.4.6). Imported chunks' css first, the entry's own last,
   deduped. */
function collectCss(
  manifest: Record<string, ManifestChunk>,
  key: string,
  seen = new Set<string>(),
): string[] {
  if (seen.has(key)) return [];
  seen.add(key);
  const chunk = manifest[key];
  if (!chunk) return [];
  const css = (chunk.imports ?? []).flatMap((imp) => collectCss(manifest, imp, seen));
  css.push(...(chunk.css ?? []));
  return [...new Set(css)];
}
