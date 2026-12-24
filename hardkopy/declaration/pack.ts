/* A pack is a level's shipped set: one module whose import graph —
   stylesheets, island activations, their dependencies — is exactly what that
   level's pages load. One per module, as its default export:

     export default pack(import.meta, { Menu: activateMenu });

   Why `import.meta` rather than a path string, and why exactly one pack per
   module: decisions.md and rules.md.

   This module ships. A pack is bundled for the browser, so `pack` runs there
   too; it only records. The url is read by the build alone
   (internal/entries.ts), which is where one that isn't a real file becomes
   fatal. */
import type { Islands } from '#hardkopy/browser/activate.ts';

export interface Pack<I extends Islands = Islands> {
  /** The pack module's own identity, verbatim from `import.meta.url`. */
  readonly url: string;
  /** The islands this pack declares; may be empty. The literal type is
      preserved so `keyof typeof pack.islands` pins island names at the
      emitters. */
  readonly islands: I;
}

export function pack<I extends Islands>(meta: ImportMeta, islands: I): Pack<I> {
  if (typeof meta.url !== 'string' || meta.url === '') {
    throw new Error(
      'pack(import.meta, …): import.meta.url is missing — the pack has no identity to record',
    );
  }
  return { url: meta.url, islands };
}
