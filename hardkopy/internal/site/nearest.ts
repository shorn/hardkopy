/* The "did you mean" at the end of an error: what the author most likely wanted to
   write, for an address or a name that isn't there. */
import type { SiteItem } from '#hardkopy/internal/site/site-model.ts';

type Addressed = Pick<SiteItem, 'address'>;

/** The last part of a path. '/about.html' has the same one as '/about', because a page's
    file is an easy thing to write in place of its address. */
const leafOf = (path: string): string => path.split('/').filter(Boolean).at(-1)?.replace(/\.html$/, '') ?? '/';

function editDistance(a: string, b: string): number {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let diag = row[0]!;
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const next = Math.min(
        row[j]! + 1,
        row[j - 1]! + 1,
        diag + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
      diag = row[j]!;
      row[j] = next;
    }
  }
  return row[b.length]!;
}

/** The candidate that a mistyped name was meant to be, by the name that `nameOf` gives
    each. None if they're all more than two edits away, because that isn't a typo. */
function nearest(name: string, candidates: Iterable<string>, nameOf = (it: string) => it): string | undefined {
  const distances = [...candidates].map((it) => ({ it, edits: editDistance(name, nameOf(it)) }));
  return distances.filter(({ edits }) => edits <= 2).toSorted((a, b) => a.edits - b.edits)[0]?.it;
}

/** ' — did you mean …?' for a missed route, or ''. A route that ends with the same
    segment, at any nesting, comes before a typo — the dominant miss once a site
    nests is the right leaf at the wrong level.
    `path` is a path inside the site. The hint puts `prefix` in front of every
    path it names, because an author who mistyped a link has to write the whole
    URL. One who mistyped a route in a declaration doesn't, so that caller
    passes no prefix. */
export function nearestRoute(path: string, pages: readonly Addressed[], prefix = ''): string {
  const routes = pages.map(({ address }) => address);
  const leaf = leafOf(path);
  // A site can have any number of them, such as index.html in public/.
  const sameLeaf = routes
    .filter((r) => leafOf(r) === leaf && r !== path)
    .toSorted((a, b) => editDistance(path, a) - editDistance(path, b))
    .slice(0, 3);
  const typo = nearest(leaf, routes, leafOf);
  const meant = sameLeaf.length > 0 || typo === undefined ? sameLeaf : [typo];
  return meant.length === 0 ? '' : ` — did you mean ${meant.map((r) => prefix + r).join(' or ')}?`;
}

/** ' — did you mean "x"?' for a missed id, or ''. */
export function nearestName(name: string, candidates: Iterable<string>): string {
  const meant = nearest(name, candidates);
  return meant === undefined ? '' : ` — did you mean "${meant}"?`;
}
