/* Keeps the ids apart that React makes up in the islands of a page.

   Each island is rendered by itself, so useId makes the same ids in every one of
   them. The first island on a page keeps them as they are, and every other one
   gets a prefix for its ids. The browser has to make the same ids, so the prefix is
   on the island's element, where browser/react.ts reads it.

   An island gets its prefix whether its HTML has an id or not, because it can show
   one later. React's own useId would give a prefix too, but a site can also call an
   island as a function, where no hook works. So the islands are counted in a module
   slot, which is safe for the reason given in internal/routes.ts. */
let count = 0;

/** Render one page, and count its islands from the start. */
export function withIslandIds(render: () => string): string {
  count = 0;
  return render();
}

/** The prefix for the ids of the island that is rendered next. The first one on the
    page has none. */
export function nextIdPrefix(): string | undefined {
  count += 1;
  return count === 1 ? undefined : `island-${count}-`;
}
