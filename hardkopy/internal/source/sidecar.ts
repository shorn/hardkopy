/* A typed sidecar for every file in src/ that TypeScript can't import by itself, whether anything
   imports it or not, so an import of one typechecks.

   Every sidecar of a kind is byte-identical, which invites collapsing them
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

   The consumer-project's root is an argument. Hardkopy assumes the folder
   convention (src/ under the root) but never imports a consumer-project. */
import { mkdir, readdir, rm, readFile, writeFile } from 'node:fs/promises';
import { basename, dirname, extname, join, relative, resolve } from 'node:path';
import { filesTypedBySite } from '#hardkopy/internal/source/declared-kind.ts';
import { fileKindOf, isKnownKind, isPublishedKind } from '#hardkopy/internal/source/file-kind.ts';

const publicDirOf = (root: string): string => resolve(root, 'public');
const publicSidecarDirOf = (root: string): string => resolve(root, 'out', 'public-sidecar');
const srcDirOf = (root: string): string => resolve(root, 'src');
const sidecarDirOf = (root: string): string => resolve(root, 'out', 'sidecar');
export const assetDirOf = (root: string): string => resolve(root, 'out', 'asset-root');

/* The two exports of an image or a font: default — the published URL, or a data: URI
   when an image sits under the consumer-project's inline limit; url — always an
   emitted file's URL, for a position that needs one (og:image). */
const publishedDecl =
  'declare const src: string;\nexport default src;\nexport declare const url: string;\n';

const markdownDecl =
  "import type { ReactNode } from 'react';\n" +
  'declare const content: () => ReactNode;\nexport default content;\n';
const stylesheetDecl =
  "import type { Stylesheet } from 'hardkopy/declaration/stylesheet';\n" +
  'declare const stylesheet: Stylesheet;\nexport default stylesheet;\n';
const importedFileDecl =
  "import type { ImportedFile } from 'hardkopy/declaration/imported-file';\n" +
  "/** Hardkopy doesn't know this kind of file. To publish it, and get its address, pass this to publishAsIs(). */\n" +
  'declare const file: ImportedFile;\nexport default file;\n';

/** The kinds of framework whose own tools give TypeScript the types of a file. */
const typedByTools: readonly string[] = ['.vue', '.svelte', '.astro', '.mdx'];

/** What an import of a file resolves to, or undefined for one that gets no sidecar:
    - .md: a compiled component
    - .css: a stylesheet that a page or the sitemap can list
      (declaration/stylesheet.ts)
    - an image or a font: where it's published (internal/source/published-kind.ts)
    - any other kind: an ImportedFile (internal/source/unknown-kind.ts). Code isn't one, and
      neither is a name without an ending, or one that an editor gives to a file for a moment
      while it saves. */
function declOf(file: string): string | undefined {
  const kind = fileKindOf(file);
  if (kind === '.md') return markdownDecl;
  if (kind === '.css') return stylesheetDecl;
  if (isPublishedKind(file)) return publishedDecl;
  const hasNoType = isKnownKind(file) || typedByTools.includes(kind) || !/^\.[a-z0-9]+$/.test(kind) || basename(file).startsWith('.');
  return hasNoType ? undefined : importedFileDecl;
}

/** Does a change to this file change what the generate phase writes? The dev watcher asks. */
export const isSidecarSource = (file: string): boolean => declOf(file) !== undefined || file.endsWith('.d.ts');

/** Generated files self-identify on their first line (rules.md): tooling and
    humans sort source-of-truth from artefact by opening the file. */
const generatedHeader = (sourceFile: string): string =>
  `// Code generated from ${basename(sourceFile)} by Hardkopy. DO NOT EDIT.\n`;

/** Every file under dir whose name ends with suffix. A missing dir is empty,
    not an error: nothing has been generated yet on a fresh clone, and a
    consumer-project without a store has no out/asset-root/. */
async function listFiles(dir: string, suffix: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true, recursive: true }).catch(() => []);
  return entries
    .filter((e) => e.isFile() && e.name.endsWith(suffix))
    .map((e) => join(e.parentPath, e.name));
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

/** Delete sidecars matching suffix that no source file claims. Nothing else
    cleans the mirror. Returns what it removed. */
async function pruneOrphans(
  sidecarDir: string,
  suffix: string,
  expected: ReadonlySet<string>,
): Promise<string[]> {
  const removed: string[] = [];
  for (const orphan of await listFiles(sidecarDir, suffix)) {
    if (expected.has(orphan)) continue;
    await rm(orphan);
    removed.push(orphan);
  }
  return removed;
}

/** Regenerate the sidecar mirror across both walked trees, and prune sidecars
    whose source no longer exists. Returns
    the paths it wrote or removed. A file present at the same position in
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
  const trees = [srcDirOf(root), assetDir];
  const changed: string[] = [];

  const isTypedBySite = await filesTypedBySite(root);
  const texts = new Map<string, string>();
  for (const tree of trees) {
    for (const file of await listFiles(tree, '')) {
      const decl = declOf(file);
      // A .md or a .css is always Hardkopy's.
      if (decl === undefined || (![markdownDecl, stylesheetDecl].includes(decl) && isTypedBySite(file))) continue;
      // TypeScript looks for photo.d.JPG.ts if the import says photo.JPG.
      const ext = extname(file);
      const sidecar = `${file.slice(0, -ext.length)}.d${ext}.ts`;
      const target = join(sidecarDir, relative(tree, sidecar));
      texts.set(target, generatedHeader(file) + decl);
      if (tree === assetDir) texts.set(sidecar, generatedHeader(file) + decl);
    }
  }
  // Before anything is written. On Windows and macOS, the sidecar of photo.jpg is otherwise written
  // into that of photo.JPG, if that's what it was called before, and then deleted with it.
  changed.push(...(await pruneOrphans(sidecarDir, '.ts', new Set(texts.keys()))));
  for (const [target, text] of texts) if (await writeIfChanged(target, text)) changed.push(target);

  changed.push(...(await generatePublicSidecars(root)));
  return changed;
}

/* The types of the files in public/, any of which can be imported for its address
   (internal/source/public-file.ts). A site's package.json has the import that leads to them:

     "#public/*": { "types": "./out/public-sidecar/*.d.ts", "default": "./public/*" }

   Each is the file's whole name with `.d.ts` behind it, so kopi.svg.d.ts and not
   kopi.d.svg.ts as above. That way tsc (6.0.3) has no rules of its own for a .json file, and
   finds a file without an extension too. */
async function generatePublicSidecars(root: string): Promise<string[]> {
  const publicDir = publicDirOf(root);
  const sidecarDir = publicSidecarDirOf(root);
  const changed: string[] = [];
  const expected = new Set<string>();
  for (const file of await listFiles(publicDir, '')) {
    const target = `${join(sidecarDir, relative(publicDir, file))}.d.ts`;
    expected.add(target);
    if (await writeIfChanged(target, generatedHeader(file) + publicFileDecl)) changed.push(target);
  }
  return [...changed, ...(await pruneOrphans(sidecarDir, '.d.ts', expected))];
}

const publicFileDecl =
  '/** The address of the file on the site. */\ndeclare const address: string;\nexport default address;\n';
