/* The browser half of the island contract. Nothing in a consumer-project calls
   activate: the build emits an entry that does, for every bundle declaring
   islands. A consumer-project imports this module only to name the Activate type
   an adapter satisfies.

   An island is prerendered markup plus an activation — a plain function
   attaching behavior to the container. That is the whole contract, so a
   framework is one strategy among several (react.ts is the adapter Hardkopy
   ships), and only a bundle whose activations import a framework carries one.

   The types live here rather than in declaration/ because they describe code
   that ships; types are erased, so naming them beside it costs a browser
   nothing.

   Two guarantees the island contract rests on:
   - activate claims only the names in the table it is handed, so two bundles on
     one page cannot fight over a container — internal/check-island.ts makes a
     duplicated name fatal at build rather than a race here
   - one failing island is logged and skipped, so it cannot abort the rest */

/** An island's browser behavior: attach it to the island's rendered container.
    Props arrive JSON-parsed from the container's data-props attribute. */
export type Activate = (el: HTMLElement, props: unknown) => void;

/** A bundle's island table: island name → activation. May be empty (a css-only
    bundle), in which case no browser entry is emitted for it. */
export type Islands = Record<string, Activate>;

export function activate(islands: Islands, scope: ParentNode = document): void {
  const run = (): void => {
    for (const [name, activation] of Object.entries(islands)) {
      scope.querySelectorAll<HTMLElement>(`[data-island="${name}"]`).forEach((el) => {
        let props: unknown = {};
        try {
          props = JSON.parse(el.dataset['props'] ?? '{}');
        } catch (err) {
          console.error(`[islands] could not parse props for "${name}"`, err);
        }
        try {
          activation(el, props);
        } catch (err) {
          console.error(`[islands] activation failed for "${name}"`, err);
        }
      });
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', run);
  } else {
    run();
  }
}
