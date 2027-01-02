/* What a `.md` file compiles to: a module whose default export renders it.
   The parsing happens inside compileMd during prerender, so no markdown
   machinery reaches a browser.

   This is the value half. The type half is the sidecar (internal/source/sidecar.ts),
   which is what makes a typo'd `.md` import a type error.

   Image refs become real imports, so each resolves, typechecks the build's
   way (internal/source/published-kind.ts — literal first, out/asset-root fallback),
   and a dangling ref fails naming this .md file as the importer. The ref →
   URL map rides into compileMd so the vocabulary renders the published URL.
   The classes are closed:
   - relative, to a file in public/ — of any kind, and the image gets the file's
     address (internal/source/public-file.ts)
   - any other relative one — checked import, which is refused for a kind that Hardkopy
     doesn't know unless code passes the file to publishAsIs(). `..` is allowed (ordinary markdown, and the
     literal ../out/asset-root/… spelling is the one an IDE preview renders
     for a non-committed image); `./` and /asset-root/ are the house style
     — convention, not enforcement (rules.md)
   - /asset-root/<tree path> — any file in the asset root, checked; emitted
     as the root-relative specifier, because imports maps are
     package-scoped (fixtures could not resolve the alias) and `#` in an md
     destination is anchor syntax — the TSX side spells the same ref
     #asset-root/<tree path>
   - http(s):// — external by definition, verbatim
   - any other rooted ref — refused

   A link isn't looked at here. A relative one names a file, and which page that is
   isn't known until the page renders (internal/site/source-link.ts).

   Kept apart from the Vite plugin that hosts it so the two rules — which ids
   are `.md` modules, and what one compiles to — are readable without reading
   plugin wiring. */
import { dirname, relative, resolve } from 'node:path';
import { normalizePath } from 'vite';
import { fileKindOf, isImage, isKnownKind } from '#hardkopy/internal/source/file-kind.ts';
import { listImageRefs } from '#hardkopy/internal/source/md-ast.ts';
import { pathInPublic } from '#hardkopy/internal/source/public-file.ts';

/** Plain .md ids only; ids with a query (e.g. ?raw) keep Vite's own handling. */
export function isMdModuleId(id: string): boolean {
  return id.endsWith('.md');
}

/** A checked image ref: as written in the prose (the map key the vocabulary
    resolves by), and as the module imports it. */
interface MdImageRef {
  raw: string;
  specifier: string;
}

function classifyImageRefs(source: string, root: string, mdFile: string): MdImageRef[] {
  const out = new Map<string, MdImageRef>();
  for (const raw of listImageRefs(source)) {
    if (/^(https?:)?\/\//.test(raw)) continue;
    const assetRoot = raw.startsWith('/asset-root/');
    if (raw.startsWith('/') && !assetRoot) {
      throw new Error(
        `root-absolute image ref in ${mdFile}: ![](${raw}) — a prose ref is relative, /asset-root/…, or http(s); nothing else`,
      );
    }
    const inPublic = pathInPublic(root, resolve(root, dirname(mdFile), raw)) !== undefined;
    const isOther = isKnownKind(raw) || fileKindOf(raw) === '' || /[?#]/.test(raw);
    if (!isImage(raw) && !inPublic && isOther) {
      throw new Error(`image ref in ${mdFile} isn't the path of an image: ![](${raw})`);
    }
    const specifier = assetRoot
      ? `/out${raw}`
      : // CommonMark authors write refs with and without the ./ — an import needs it
        raw.startsWith('./') || raw.startsWith('../')
        ? raw
        : `./${raw}`;
    out.set(raw, { raw, specifier });
  }
  return [...out.values()];
}

/** The module source a .md file transforms into. `vocabulary` is the import specifier
    of the module exporting compileMd — the consumer-project's md-vocabulary binding.
    `root` and the absolute `id` locate the file: refs resolve from its directory,
    and errors name it root-relatively. */
export function mdModuleSource(source: string, vocabulary: string, root: string, id: string): string {
  const mdFile = normalizePath(relative(root, id));
  const refs = classifyImageRefs(source, root, mdFile);
  const imports = refs
    .map((ref, i) => `import u${i} from ${JSON.stringify(ref.specifier)};\n`)
    .join('');
  // An ImportedFile has its address inside (internal/source/unknown-kind.ts).
  const valueOf = ({ raw }: MdImageRef, i: number): string => (isImage(raw) ? `u${i}` : `u${i}.address ?? u${i}`);
  const refMap = `{ ${refs.map((ref, i) => `${JSON.stringify(ref.raw)}: ${valueOf(ref, i)}`).join(', ')} }`;
  return (
    `import { compileMd } from ${JSON.stringify(vocabulary)};\n` +
    imports +
    `export default compileMd(${JSON.stringify(source)}, ${refMap}, ${JSON.stringify(mdFile)});\n`
  );
}
