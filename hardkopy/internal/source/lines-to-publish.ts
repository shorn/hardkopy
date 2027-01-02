/* The code that publishes a file of an unknown file-kind, for an error to show. Somebody pastes
   it, so it has to work as it is. */
import { readFileSync } from 'node:fs';
import { basename, posix, resolve } from 'node:path';
import { fileKindOf } from '#hardkopy/internal/source/file-kind.ts';
import { isFile } from '#hardkopy/internal/source/public-file.ts';

/** The lines to add to `into`. They leave out the imports that it has already. All the paths are
    from the root. */
export function linesToPublish(root: string, into: string, files: readonly string[], isAddressUsed: boolean): string[] {
  const code = isFile(resolve(root, into)) ? readFileSync(resolve(root, into), 'utf8') : '';
  const taken = new Set(code.match(/[\p{L}\p{N}_$]+/gu));
  const unused = (name: string): string => {
    const names = [name, ...Array.from(taken, (_, i) => `${name}${i + 2}`)];
    const found = names.find((it) => !taken.has(it)) ?? name;
    taken.add(found);
    return found;
  };
  const [importedFunction = ''] = /\bpublishAsIs(?:\s+as\s+[\w$]+)?(?=[^{}]*\}\s*from\s*["'][^"']*publish-as-is)/.exec(code) ?? [];
  const call = importedFunction.split(/\s+as\s+/)[1] ?? 'publishAsIs';
  const imports = [...code.matchAll(/^import\s+([\w$]+)\s+from\s+["']([^"'?]+)["']/gm)];

  const lines = files.map((file) => {
    const path = pathFrom(into, file);
    const existing = imports.find(([, , from]) => from === path)?.[1];
    const name = existing ?? unused(nameFor(file));
    return {
      imports: existing === undefined ? [`import ${name} from ${path.includes("'") ? JSON.stringify(path) : `'${path}'`};`] : [],
      use: isAddressUsed ? `const ${unused(`${name}Url`)} = ${call}(${name});` : `${call}(${name});`,
    };
  });
  return [
    ...(importedFunction === '' ? ["import { publishAsIs } from 'hardkopy/build-library/publish-as-is';"] : []),
    ...lines.flatMap((it) => it.imports),
    ...lines.map(({ use }) => use),
  ];
}

/** A file of the asset-store is imported as if it were in src/. */
function pathFrom(into: string, file: string): string {
  const path = posix.relative(posix.dirname(into), file.replace(/^out\/asset-root\//, 'src/'));
  return path.startsWith('../') ? path : `./${path}`;
}

/** '2027-site plan.dwg' is sitePlanDwg. A name in code can't start with a digit. */
function nameFor(file: string): string {
  const [first = 'file', ...others] = basename(file).slice(0, -fileKindOf(file).length)
    .replace(/^[^\p{L}]+/u, '').split(/[^\p{L}\d]+/u).filter(Boolean);
  const capital = (word: string): string => word[0]!.toUpperCase() + word.slice(1);
  return first[0]!.toLowerCase() + first.slice(1) + [...others, fileKindOf(file).replace(/[^\p{L}\d]/gu, '')].filter(Boolean).map(capital).join('');
}
