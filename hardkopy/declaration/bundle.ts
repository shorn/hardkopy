/* A bundle is the scripts and styles that a page loads, or every page if it's the
   site's: one module, and everything that it imports. One per module, as its
   default export:

     export default bundle(import.meta, { Menu: activateMenu });

   Why `import.meta` rather than a path string, and why exactly one bundle per
   module: decisions.md and rules.md.

   This module ships. A bundle is compiled for the browser, so `bundle` runs there
   too; it only records. The url is read by the build alone
   (internal/entries.ts), which is where one that isn't a real file becomes
   fatal. */
import type { Islands } from '#hardkopy/browser/activate.ts';

export interface Bundle<I extends Islands = Islands> {
  /** The bundle module's own identity, verbatim from `import.meta.url`. */
  readonly url: string;
  /** The islands this bundle declares; may be empty. The literal type is
      preserved so `keyof typeof bundle.islands` pins island names at the
      emitters. */
  readonly islands: I;
}

export function bundle<I extends Islands>(meta: ImportMeta, islands: I): Bundle<I> {
  if (typeof meta.url !== 'string' || meta.url === '') {
    throw new Error(
      'bundle(import.meta, …): import.meta.url is missing — the bundle has no identity to record',
    );
  }
  return { url: meta.url, islands };
}
