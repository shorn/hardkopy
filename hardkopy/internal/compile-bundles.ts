/* Has Vite compile every bundle that the site declares, in one build with many
   inputs, so shared modules land in common chunks rather than in each bundle.

   What gets used as a bundle's input depends on whether it declares islands:
   - with islands — its synthesized entry (internal/entries.ts), so something
     calls activate
   - css-only — the bundle module itself, so its stylesheets are still emitted
     even though nothing starts

   Vite writes a manifest of its own. That is machinery for resolving
   hashed paths here, never part of the site, so it's left out of what this
   returns.
   `rolldownOptions` is the Vite 8 key; `rollupOptions` is a deprecated
   alias. */
import { mkdir, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { build as viteBuild, type Plugin } from 'vite';
import { malformedUrlPlugin } from '#hardkopy/internal/check-stylesheet.ts';
import { bundleEntryPlugin, type BundleEntry } from '#hardkopy/internal/entries.ts';
import type { SiteFile } from '#hardkopy/internal/model.ts';
import type { ResolvedBundle } from '#hardkopy/internal/prerender.tsx';
import { filesIn } from '#hardkopy/internal/site.ts';

interface ManifestChunk {
  file: string;
  css?: string[];
  imports?: string[];
}

/** What Vite made from a site's bundles. */
export interface CompiledBundles {
  /** What a page loads for each bundle, by the bundle's url. */
  byUrl: ReadonlyMap<string, ResolvedBundle>;
  /** Every script, stylesheet, font and so on that came out. */
  files: readonly SiteFile[];
}

export async function compileBundles(
  root: string,
  outDir: string,
  entries: readonly BundleEntry[],
  prefix: string,
  plugins: readonly Plugin[],
): Promise<CompiledBundles> {
  if (entries.length === 0) {
    // Nobody reads out/compiled/ then, but what an earlier build left there would
    // confuse whoever looks.
    await rm(outDir, { recursive: true, force: true });
    await mkdir(outDir, { recursive: true });
    return { byUrl: new Map(), files: [] };
  }
  await viteBuild({
    root,
    // What Vite puts in front of the URLs it writes into css and scripts. The
    // host has the same one (internal/host.ts).
    base: `${prefix}/`,
    logLevel: 'warn',
    plugins: [bundleEntryPlugin(root), malformedUrlPlugin(root), ...plugins],
    // Always the consumer-project's own React. A consumer-project that links to a
    // local Hardkopy folder can also reach the copy of React installed in that
    // folder, and React breaks when one page mixes two copies.
    resolve: { dedupe: ['react', 'react-dom'] },
    build: {
      outDir,
      emptyOutDir: true,
      // public/ is published as it is, and Vite has nothing to do with it.
      copyPublicDir: false,
      manifest: true,
      rolldownOptions: { input: entries.map((e) => e.input) },
    },
  });
  const manifest = JSON.parse(
    await readFile(join(outDir, '.vite', 'manifest.json'), 'utf8'),
  ) as Record<string, ManifestChunk>;
  const byUrl = resolveBundles(manifest, entries, prefix);
  const files = await filesIn(outDir, 'compiled', (path) => `the compiled file ${path}`);
  return { byUrl, files: files.filter(({ file }) => !file.startsWith('.vite/')) };
}

/** Each bundle's emitted script and stylesheets, read off the manifest. A bundle
    Vite did not write a row for is fatal: the prerender phase would
    otherwise resolve it to nothing and the page would silently ship no JS. */
function resolveBundles(
  manifest: Record<string, ManifestChunk>,
  entries: readonly BundleEntry[],
  prefix: string,
): Map<string, ResolvedBundle> {
  const resolved = new Map<string, ResolvedBundle>();
  for (const entry of entries) {
    const chunk = manifest[entry.manifestKey];
    if (!chunk) throw new Error(`[compile] bundle not found in Vite's manifest: ${entry.manifestKey}`);
    resolved.set(entry.bundle.url, {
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
   walk; vite 8.0.16). Imported chunks' css first, the entry's own last,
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
