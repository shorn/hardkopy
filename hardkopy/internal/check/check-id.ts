/* Checks that an id is on a page once, and says which ids a link can lead to. */
import type { Element } from 'hast';
import { decode } from '#hardkopy/internal/site/address.ts';
import type { Found } from '#hardkopy/internal/site/look-up.ts';
import type { Problem, RenderedPage, Site } from '#hardkopy/internal/site/site-model.ts';
import { nearestName } from '#hardkopy/internal/site/nearest.ts';
import { checkedElements } from '#hardkopy/internal/page/page-tree.ts';
import { madeFor, placeOfText } from '#hardkopy/internal/check/source-place.ts';
import type { SourceModel } from '#hardkopy/internal/source/source-model.ts';
import { pageLabel } from '#hardkopy/internal/site/routes.ts';

/** The ids on each page, by its route. */
export type IdsByRoute = ReadonlyMap<string | undefined, ReadonlySet<string>>;

/** What a fragment can name: an id, or the name of an <a>. */
export const idsOf = (pages: readonly RenderedPage[]): IdsByRoute =>
  new Map(
    pages.map(({ address, tree }) => {
      const named = checkedElements(tree).flatMap(({ tagName, properties: { id, name } }) => [id, tagName === 'a' && name]);
      return [address, new Set(named.filter((it) => typeof it === 'string'))];
    }),
  );

/** What's wrong with the fragment of a link that leads somewhere. `page` is what the
    link is on. In dev, only the page that's asked for has ids here.

    Only for a link. A drawing can name an id too, as in <use href="#cup">, but the
    element that has it may come from a script or a library, and the author couldn't
    do anything about it. */
export function missingId(
  address: string,
  { url, item }: Found,
  idsByRoute: IdsByRoute,
  page?: RenderedPage,
): string | undefined {
  // Without a url it's a fragment on the not-found page, which has no route.
  if (url !== undefined && item?.kind !== 'page') return undefined;
  const ids = idsByRoute.get(item?.address);
  // ':~:' starts a part that says which text to scroll to, and names no id.
  const fragment = (url?.hash ?? address).slice(1).split(':~:')[0]!;
  // '#' and '#top' lead to the top of any page.
  if (ids === undefined || fragment === '' || fragment.toLowerCase() === 'top') return undefined;
  const id = decode(fragment) ?? fragment;
  if (ids.has(id)) return undefined;
  const target = item?.address === page?.address ? 'this page' : item?.address;
  return `— ${target} has no id "${id}"${nearestName(id, ids)}`;
}

/** A duplicate id is invalid HTML that silently breaks every fragment link and aria
    ref to it. */
export const checkIds = (site: Site, pages: readonly RenderedPage[], source: SourceModel): Problem[] =>
  pages.flatMap((page) =>
    repeatedIds(checkedElements(page.tree)).map((id) => ({
      where: pageLabel(page),
      what: `duplicate id "${id}" — ids must be unique within a page`,
      place: placeOfText(site, source, page, madeFor(site, page.written).filter(({ tag, props }) => tag !== undefined && props['id'] === id), id),
    })),
  );

function repeatedIds(elements: readonly Element[]): string[] {
  const ids = new Set<string>();
  return elements.flatMap(({ properties: { id } }) => {
    if (typeof id !== 'string') return [];
    if (ids.has(id)) return id;
    ids.add(id);
    return [];
  });
}
