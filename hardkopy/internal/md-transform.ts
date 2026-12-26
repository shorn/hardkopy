/* What a `.md` file compiles to: a module whose default export renders it.
   The parsing happens inside compileMd during prerender, so no markdown
   machinery reaches a browser.

   This is the value half. The type half is the sidecar (internal/sidecar.ts),
   which is what makes a typo'd `.md` import a type error.

   Image refs become real imports, so each resolves, typechecks the build's
   way (internal/image-modules.ts — literal first, out/asset-root fallback),
   and a dangling ref fails naming this .md file as the importer. The ref →
   URL map rides into compileMd so the vocabulary renders the published URL.
   The classes are closed:
   - relative — checked import. `..` is allowed (ordinary markdown, and the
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

   Link refs get the same treatment with a different mechanism, because their
   targets are pages, not modules to import. A relative link names the target
   page's source file or directory — the form an editor resolves natively
   (goal.md's References) — checked against the filesystem here, then
   mapped file → page → route while the page renders (build-library/markdown.ts
   through internal/routes.ts, which is where a file no page claims is fatal).
   A '/'-rooted link is a route ref, untouched here and checked at the same
   render point; schemes, `//`, and `#fragment` pass through. A relative link
   whose destination is an image is refused outright: no image URL exists to
   link until something imports it, so the href could only dangle — embed the
   image with `![]()` instead.

   Kept apart from the Vite plugin that hosts it so the two rules — which ids
   are `.md` modules, and what one compiles to — are readable without reading
   plugin wiring. */
import { existsSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { normalizePath } from 'vite';
import { decodePath } from '#hardkopy/internal/address.ts';
import { imageMime, imageMimeByExtension } from '#hardkopy/internal/image-kind.ts';
import { listImageRefs, listLinkRefs } from '#hardkopy/internal/md-ast.ts';
import { isExternalRef, splitFragment } from '#hardkopy/internal/routes.ts';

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

function classifyImageRefs(source: string, mdFile: string): MdImageRef[] {
  const out = new Map<string, MdImageRef>();
  for (const raw of listImageRefs(source)) {
    if (/^(https?:)?\/\//.test(raw)) continue;
    const assetRoot = raw.startsWith('/asset-root/');
    if (raw.startsWith('/') && !assetRoot) {
      throw new Error(
        `root-absolute image ref in ${mdFile}: ![](${raw}) — a prose ref is relative, /asset-root/…, or http(s); nothing else`,
      );
    }
    if (imageMime(raw) === undefined) {
      const kinds = Object.keys(imageMimeByExtension).join(', ');
      throw new Error(
        `image ref in ${mdFile} is not a kind that Hardkopy publishes: ![](${raw}) — it has to be one of ${kinds}`,
      );
    }
    // the name on disk: an editor that completes a path escapes the spaces in it
    const path = decodePath(raw);
    const specifier = assetRoot
      ? `/out${path}`
      : // CommonMark authors write refs with and without the ./ — an import needs it
        path.startsWith('./') || path.startsWith('../')
        ? path
        : `./${path}`;
    out.set(raw, { raw, specifier });
  }
  return [...out.values()];
}

/** Relative link refs resolved to root-relative target paths, each checked to
    exist — the filesystem is markdown's native resolver, so what the editor
    resolves is exactly what is checked. Keys are the ref as written minus any
    fragment, which is how the render-time lookup asks for them. */
function classifyLinkRefs(
  source: string,
  root: string,
  id: string,
  mdFile: string,
): { targets: Record<string, string>; watched: string[] } {
  const targets: Record<string, string> = {};
  const watched: string[] = [];
  for (const raw of listLinkRefs(source)) {
    if (isExternalRef(raw)) continue;
    if (raw.startsWith('#') || raw.startsWith('/') || raw === '') continue;
    const [path] = splitFragment(raw);
    if (path === '' || Object.hasOwn(targets, path)) continue;
    if (imageMime(path) !== undefined) {
      throw new Error(
        `md link ref (${raw}) in ${mdFile} names an image — no image URL exists to link until something imports it; embed it with ![](${raw})`,
      );
    }
    const file = resolve(dirname(id), path);
    const target = normalizePath(relative(root, file));
    if (target.startsWith('..')) {
      throw new Error(`md link ref (${raw}) in ${mdFile} lies outside the consumer-project's root: ${file}`);
    }
    if (!existsSync(file)) {
      throw new Error(
        `dangling md link ref: (${raw}) in ${mdFile} — no file at ${target} (a dangling reference is fatal at build — goal.md)`,
      );
    }
    targets[path] = target;
    watched.push(normalizePath(file));
  }
  return { targets, watched };
}

/** The module source a .md file transforms into, plus the link-target files
    the host should watch (a rename that breaks a link must invalidate this
    module). `vocabulary` is the import specifier of the module exporting
    compileMd — the consumer-project's md-vocabulary binding. `root` and the
    absolute `id` locate the file: refs resolve from its directory, and errors name
    it root-relatively. */
export function mdModuleSource(
  source: string,
  vocabulary: string,
  root: string,
  id: string,
): { code: string; watched: string[] } {
  const mdFile = normalizePath(relative(root, id));
  const refs = classifyImageRefs(source, mdFile);
  const links = classifyLinkRefs(source, root, id, mdFile);
  const imports = refs
    .map((ref, i) => `import u${i} from ${JSON.stringify(ref.specifier)};\n`)
    .join('');
  const refMap =
    refs.length === 0
      ? ', undefined'
      : `, { ${refs.map((ref, i) => `${JSON.stringify(ref.raw)}: u${i}`).join(', ')} }`;
  const linkContext = `, { file: ${JSON.stringify(mdFile)}, targets: ${JSON.stringify(links.targets)} }`;
  const code =
    `import { compileMd } from ${JSON.stringify(vocabulary)};\n` +
    imports +
    `export default compileMd(${JSON.stringify(source)}${refMap}${linkContext});\n`;
  return { code, watched: links.watched };
}
