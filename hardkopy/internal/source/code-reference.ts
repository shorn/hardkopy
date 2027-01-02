/* What a module's code says about other files, and that Vite keeps no record of (vite 8.0.16). */

/** A node of the syntax tree that `this.parse` gives a plugin. */
interface Node {
  type: string;
  [part: string]: unknown;
}

/** Undefined if it isn't JavaScript. A stylesheet or a data file is a module too, and can have any
    word in it. */
export function programOf(plugin: { parse: (code: string) => unknown }, code: string): unknown {
  try {
    return plugin.parse(code);
  } catch {
    return undefined;
  }
}

function* nodesIn(part: unknown): Generator<Node> {
  if (Array.isArray(part)) {
    for (const it of part) yield* nodesIn(it);
  } else if (part !== null && typeof part === 'object' && !(part instanceof RegExp)) {
    if (typeof (part as Node).type === 'string') yield part as Node;
    for (const it of Object.values(part)) yield* nodesIn(it);
  }
}

const nameOf = (node: unknown): unknown => (node as Node | undefined)?.['name'] ?? (node as Node | undefined)?.['value'];

/** What's imported in `import plan from './plan.dwg'`, for every `plan` that's passed to
    publishAsIs(). */
export function passedToPublishAsIs(program: unknown): string[] {
  const nodes = [...nodesIn(program)];
  const sources = new Map<unknown, string>();
  const functions = new Set<unknown>();
  for (const { type, specifiers, source } of nodes) {
    if (type !== 'ImportDeclaration') continue;
    for (const specifier of specifiers as Node[]) {
      const imported = specifier.type === 'ImportDefaultSpecifier' ? 'default' : nameOf(specifier['imported']);
      if (imported === 'default') sources.set(nameOf(specifier['local']), String(nameOf(source)));
      if (imported === 'publishAsIs') functions.add(nameOf(specifier['local']));
    }
  }
  return nodes.flatMap(({ type, callee, arguments: given }) => {
    if (type !== 'CallExpression' || !functions.has(nameOf(callee))) return [];
    return sources.get(nameOf((given as Node[])[0])) ?? [];
  });
}

/** The paths in `new URL('./film.webm', import.meta.url)`, each with the query that an import
    would need to do the same. In browser code, Vite publishes what such a path leads to, or
    compiles it if it's for a worker. */
export function pathsInUrls(program: unknown): string[] {
  const nodes = [...nodesIn(program)].filter(({ type }) => type === 'NewExpression');
  const given = ({ arguments: all }: Node): Node[] => all as Node[];
  const workers = new Set(
    nodes.filter(({ callee }) => ['Worker', 'SharedWorker'].includes(String(nameOf(callee)))).map((node) => given(node)[0]),
  );
  return nodes.flatMap((node) => {
    const [path, base] = given(node);
    if (nameOf(node['callee']) !== 'URL' || typeof path?.['value'] !== 'string' || !isMetaUrl(base)) return [];
    return `${path['value'].split(/[?#]/)[0]}?${workers.has(node) ? 'worker' : 'url'}`;
  });
}

const isMetaUrl = (node: Node | undefined): boolean =>
  node?.type === 'MemberExpression' && (node['object'] as Node).type === 'MetaProperty' && nameOf(node['property']) === 'url';
