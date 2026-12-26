/* A typed sidecar per content file, so a content import typechecks, and "Go to
   definition" on the imported name opens the content file.

   Every sidecar of a kind has the same declaration, which invites collapsing them
   into one `declare module '*.md'`. That is the thing to not do: a wildcard
   matches import strings without touching the disk, so a typo'd path would
   typecheck and fail at build instead of in the editor — per-file sidecars
   make the type checker verify existence (rules.md).

   How tsc finds them: allowArbitraryExtensions plus rootDirs, which overlays
   the mirror onto src/ as one virtual directory. Hence nothing generated sits
   beside the content and nothing generated is committed — prepare, dev and
   build each regenerate.

   Two trees are walked: src/ (committed content) and out/asset-root/ (the
   mirrored store), each mapped to its tree-relative position in out/sidecar/
   — the type half of the resolution rule that tries a reference literally
   first and falls back to the same position under out/asset-root/.

   The consumer-project's root is an argument. Hardkopy assumes the layout
   convention (src/ under the root) but never imports a consumer-project. */
import { mkdir, readdir, rm, readFile, writeFile } from 'node:fs/promises';
import { basename, dirname, extname, join, relative, resolve, sep } from 'node:path';
import { imageMime } from '#hardkopy/internal/image-kind.ts';

const srcDirOf = (root: string): string => resolve(root, 'src');
const sidecarDirOf = (root: string): string => resolve(root, 'out', 'sidecar');
export const assetDirOf = (root: string): string => resolve(root, 'out', 'asset-root');

/* An image module's two exports: default — the published URL, or a data: URI
   when the file sits under the consumer-project's inline limit; url — always an
   emitted file's URL, for a position that needs one (og:image). */
const imageDecl =
  'declare const src: string;\nexport default src;\nexport declare const url: string;\n';

/* Extension → what an import of that file resolves to, for every kind of file
   but a picture. Those have a table of their own (internal/image-kind.ts).
   - .md: a compiled component
   - .css: side-effect only — importing carries the styles into that level's
     pack */
const KIND_DECLS: Record<string, string> = {
  '.md':
    `import type { ReactNode } from 'react';\n` +
    `declare const content: () => ReactNode;\nexport default content;\n`,
  '.css': 'export {};\n',
};

/** What an import of this file resolves to. Undefined for a file that needs no
    sidecar. */
const declarationOf = (file: string): string | undefined =>
  imageMime(file) === undefined ? KIND_DECLS[extname(file)] : imageDecl;

/** Is this a file the generate phase writes a sidecar for? The dev watcher
    keys its regeneration on the same tables. */
export const isSidecarSource = (file: string): boolean => declarationOf(file) !== undefined;

/** The sidecar's own name: photo.png has photo.d.png.ts. tsc looks for the
    extension exactly as the import has it, so its case is kept. */
const sidecarName = (file: string): string => {
  const ext = extname(file);
  return `${file.slice(0, -ext.length)}.d${ext}.ts`;
};

/** The file that a sidecar is for, by the sidecar's name. Undefined for a file
    that isn't named as one. */
const sourceName = (sidecar: string): string | undefined => {
  const [, stem, ext] = /^(.*)\.d(\.[^.]+)\.ts$/.exec(basename(sidecar)) ?? [];
  return stem === undefined || ext === undefined ? undefined : `${stem}${ext}`;
};

/** Generated files self-identify on their first line (rules.md): tooling and
    humans sort source-of-truth from artefact by opening the file. */
const generatedHeader = (sourceFile: string): string =>
  `// Code generated from ${basename(sourceFile)} by Hardkopy. DO NOT EDIT.\n`;

/** The last line of a sidecar: a source map that leads every place in it to the
    top of the content file, which is how an editor gets from the import to the
    prose or the picture. It is the map that tsc writes for a .d.ts file, and
    tsserver needs its `file` (typescript 6.0.3).
    It has one mapping before the declaration and one after it. tsserver goes by
    the next mapping from a place, and a source map is normally read by the one
    before. */
function mapToSource(sidecar: string, sourceFile: string, lines: number): string {
  const map = {
    version: 3,
    file: basename(sidecar),
    sources: [relative(dirname(sidecar), sourceFile).split(sep).join('/')],
    names: [],
    mappings: `AAAA${';'.repeat(lines)}AAAA`,
  };
  const json = Buffer.from(JSON.stringify(map)).toString('base64');
  return `//# sourceMappingURL=data:application/json;charset=utf-8;base64,${json}\n`;
}

/** The whole text of one sidecar. */
function sidecarText(sidecar: string, sourceFile: string, declaration: string): string {
  const text = generatedHeader(sourceFile) + declaration;
  return text + mapToSource(sidecar, sourceFile, text.split('\n').length - 1);
}

/** Every file under dir. A missing dir is empty, not an error: nothing has been
    generated yet on a fresh clone, and a consumer-project without a store has no
    out/asset-root/. */
async function listFiles(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true, recursive: true }).catch(() => []);
  return entries.filter((e) => e.isFile()).map((e) => join(e.parentPath, e.name));
}

/** Write only when the content differs, so an unchanged sidecar keeps its
    mtime and neither tsc nor the dev watcher sees a spurious edit. */
async function writeIfChanged(target: string, content: string): Promise<boolean> {
  const current = await readFile(target, 'utf8').catch(() => undefined);
  if (current === content) return false;
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, content, 'utf8');
  return true;
}

/** Delete the sidecars that no source file claims. Nothing else cleans the
    mirror. Returns what it removed. */
async function pruneOrphans(sidecarDir: string, expected: ReadonlySet<string>): Promise<string[]> {
  const removed: string[] = [];
  for (const file of await listFiles(sidecarDir)) {
    const source = sourceName(file);
    if (expected.has(file) || source === undefined || !isSidecarSource(source)) continue;
    await rm(file);
    removed.push(file);
  }
  return removed;
}

/** Regenerate the sidecar mirror across both walked trees, and prune sidecars
    whose source no longer exists. Returns the paths it wrote or removed. A file present at the same position in
    both trees claims the same sidecar twice, identically — the ambiguity
    itself is the resolver's to refuse, not the type half's.

    Asset-tree files get a SECOND declaration, beside the file itself:
    a `#asset-root/<key>` import resolves through package.json imports, and
    tsc looks for the declaration next to the resolved target — rootDirs does
    not apply there (spike-verified). No pruning needed for these: the mirror
    wipes the tree each prepare and this regenerates them after. */
export async function generateSidecars(root: string): Promise<string[]> {
  const sidecarDir = sidecarDirOf(root);
  const assetDir = assetDirOf(root);
  const expected = new Set<string>();
  const changed: string[] = [];

  for (const tree of [srcDirOf(root), assetDir]) {
    for (const file of await listFiles(tree)) {
      const declaration = declarationOf(file);
      if (declaration === undefined) continue;
      const mirrored = join(sidecarDir, sidecarName(relative(tree, file)));
      expected.add(mirrored);
      for (const target of tree === assetDir ? [mirrored, sidecarName(file)] : [mirrored]) {
        if (await writeIfChanged(target, sidecarText(target, file, declaration))) changed.push(target);
      }
    }
  }
  changed.push(...(await pruneOrphans(sidecarDir, expected)));

  return changed;
}
