/* Catches the two ways an island name can be wrong, both of which fail
   silently in a browser rather than loudly:
   - a name two lineage packs declare would double-activate, because activate
     claims containers by `data-island` across the whole document
   - a container no lineage pack declares would simply never activate

   Both messages list the names the page did declare, since that is the only
   question worth asking once either fires. Nothing enforced this before; the
   rule existed as a convention. */
import type { Pack } from '#hardkopy/declaration/pack.ts';

/** In a tag, because highlighted code can have the attribute in its text. */
const CONTAINER_NAME_RE = /<[a-z][^<>]*\sdata-island="([^"]*)"/g;

export function checkIslands(route: string, html: string, lineage: readonly Pack[]): void {
  const declaredBy = new Map<string, string>();
  for (const pack of lineage) {
    for (const name of Object.keys(pack.islands)) {
      const other = declaredBy.get(name);
      if (other !== undefined) {
        throw new Error(
          `[prerender] ${route}: island "${name}" is declared by two packs in this page's lineage — ${other} and ${pack.url}`,
        );
      }
      declaredBy.set(name, pack.url);
    }
  }

  const declared = [...declaredBy.keys()];
  const uncovered = new Set<string>();
  for (const m of html.matchAll(CONTAINER_NAME_RE)) {
    const name = m[1] ?? '';
    if (!declaredBy.has(name)) uncovered.add(name);
  }
  if (uncovered.size > 0) {
    throw new Error(
      `[prerender] ${route}: island container(s) no pack in this page's lineage declares: ${[...uncovered].join(', ')}. Declared here: ${declared.length ? declared.join(', ') : '(none)'}`,
    );
  }
}
