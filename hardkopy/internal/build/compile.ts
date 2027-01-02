/* Has Vite compile everything that a browser gets, in one build with many inputs, so that
   modules which several scripts share end up in a script of their own. The inputs are the
   files with a browser function in them, the starters (internal/browser/browser-entry.ts) and the
   stylesheets that the site lists.

   Vite writes a manifest of its own. That is machinery for resolving
   hashed paths here, never part of the site, so it's left out of what this
   returns.
   `rolldownOptions` is the Vite 8 key; `rollupOptions` is a deprecated
   alias. */
import { mkdir, readFile, rm } from 'node:fs/promises';
import { dirname, join, relative, resolve } from 'node:path';
import { build as viteBuild, normalizePath, type Plugin } from 'vite';
import type { BrowserFile } from '#hardkopy/internal/browser/browser-export.ts';
import type { SiteFile } from '#hardkopy/internal/site/site-model.ts';
import { filesIn } from '#hardkopy/internal/site/site.ts';
import { pathsInUrls, programOf } from '#hardkopy/internal/source/code-reference.ts';
import { hasQuery, isKnownKind } from '#hardkopy/internal/source/file-kind.ts';
import { isFile } from '#hardkopy/internal/source/public-file.ts';
import type { ModuleReference } from '#hardkopy/internal/source/source-model.ts';

interface ManifestChunk {
  file: string;
  css?: string[];
  imports?: string[];
}

/** What Vite made. */
export interface Compiled {
  /** Where the browser finds what an input became. Refuses anything that wasn't one. */
  as: (input: string) => Pick<BrowserFile, 'address' | 'stylesheets'>;
  /** Every script, stylesheet, font and so on that came out. */
  files: readonly SiteFile[];
  /** What the modules refer to. It goes further than what the host loaded, because Vite also
      compiles what an import() inside a function leads to, and the code of a worker. */
  references: readonly ModuleReference[];
}

/** Each input is an absolute path, and can have a query. */
export async function compile(
  root: string,
  outDir: string,
  inputs: readonly string[],
  prefix: string,
  plugins: readonly Plugin[],
  /** Those of them that the code of a worker needs too. */
  workerPlugins: readonly Plugin[] = [],
): Promise<Compiled> {
  if (inputs.length === 0) {
    // Nobody reads out/compiled/ then, but what an earlier build left there would
    // confuse whoever looks.
    await rm(outDir, { recursive: true, force: true });
    await mkdir(outDir, { recursive: true });
    return { as: compiledAs(root, {}, prefix), files: [], references: [] };
  }
  const references: ModuleReference[] = [];
  const published = new Set<string>();
  await viteBuild({
    root,
    // What Vite puts in front of the URLs it writes into css and scripts. The
    // host has the same one (internal/build/host.ts).
    base: `${prefix}/`,
    logLevel: 'warn',
    plugins: [...plugins, referencePlugin(references), publishedByVitePlugin(published)],
    // Vite compiles each worker in a build of its own, without the plugins above (vite 8.0.16).
    worker: { plugins: () => [...workerPlugins, referencePlugin(references)] },
    build: {
      outDir,
      emptyOutDir: true,
      // public/ is published as it is, and Vite has nothing to do with it.
      copyPublicDir: false,
      manifest: true,
      rolldownOptions: {
        input: [...inputs],
        // The starter calls a function by the name that its file exports it by. Without
        // this, Vite takes the exports out of every input, and says nothing (vite 8.0.16).
        preserveEntrySignatures: 'strict',
      },
    },
  });
  const manifest = JSON.parse(
    await readFile(join(outDir, '.vite', 'manifest.json'), 'utf8'),
  ) as Record<string, ManifestChunk>;
  const files = await filesIn(outDir, 'compiled', (path) => `the compiled file ${path}`);
  // An import says what it wants with its file, and then that's what counts.
  const imported = new Set(references.map(({ to }) => to.split('?')).filter(([, query = '']) => !hasQuery(query, 'raw')).map(([file]) => file));
  const others = [...published].filter((file) => !isKnownKind(file) && !imported.has(file));
  return {
    as: compiledAs(root, manifest, prefix),
    files: files.filter(({ file }) => !file.startsWith('.vite/')),
    references: [...references, ...others.map((file) => ({ from: undefined, to: `${file}?url` }))],
  };
}

/** Notes every file that Vite publishes by itself, or packs into a script or a stylesheet. Some of
    them no module is known to refer to, such as one in a url() that a PostCSS plugin writes. Vite
    asks for each whether it's small enough to pack (vite 8.0.16). */
const publishedByVitePlugin = (published: Set<string>): Plugin => ({
  name: 'hardkopy-published-by-vite',
  configResolved({ environments }) {
    const build = environments['client']?.build;
    if (build === undefined) return;
    const limit = build.assetsInlineLimit;
    build.assetsInlineLimit = (file, content) => {
      published.add(normalizePath(file));
      return typeof limit === 'function' ? limit(file, content) : content.length < limit;
    };
  },
});

/** Notes what every module refers to. */
const referencePlugin = (references: ModuleReference[]): Plugin => ({
  name: 'hardkopy-reference',
  // Not enforced to be last, because one of Vite's own plugins then has replaced each new URL().
  async transform(code, id) {
    if (!code.includes('import.meta.url') || id.startsWith('\0')) return null;
    for (const path of pathsInUrls(programOf(this, code))) {
      const beside = resolve(dirname(id), path.split('?')[0]!);
      const found = isFile(beside) ? normalizePath(beside) : (await this.resolve(path.split('?')[0]!, id))?.id;
      if (found !== undefined) references.push({ from: id, to: `${found.split('?')[0]}?${path.split('?')[1]}` });
    }
    return null;
  },
  buildEnd() {
    for (const from of this.getModuleIds()) {
      const module = this.getModuleInfo(from);
      for (const to of [...(module?.importedIds ?? []), ...(module?.dynamicallyImportedIds ?? [])]) references.push({ from, to });
    }
  },
});

/** An input that Vite has no row for is fatal. A page would otherwise ask for a script that
    isn't there. */
const compiledAs =
  (root: string, manifest: Record<string, ManifestChunk>, prefix: string): Compiled['as'] =>
  (input) => {
    const key = normalizePath(relative(root, input));
    const chunk = manifest[key];
    if (chunk === undefined) throw new Error(`[compile] not found in Vite's manifest: ${key}`);
    return {
      address: `${prefix}/${chunk.file}`,
      stylesheets: collectCss(manifest, key).map((file) => `${prefix}/${file}`),
    };
  };

/* An input's stylesheets are its own PLUS those of every chunk it imports,
   recursively: the manifest attaches a shared (code-split) chunk's css to that
   chunk's own row only, so reading just the input's row silently drops styles a
   shared module carries (Vite's backend-integration contract requires this
   walk; vite 8.0.16). Imported chunks' css first, the input's own last,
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
