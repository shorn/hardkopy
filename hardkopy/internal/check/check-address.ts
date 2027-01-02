/* Checks what every link and every other address of a page leads to, down to the id
   that a #fragment names. It takes every rendered page, because the ids are only known
   then. An address is checked as the author wrote it, and the finished HTML only for the
   addresses that nobody wrote on an element.

   It doesn't look inside a script or a comment, or at an address that no reader would
   miss, such as the cite of a <blockquote>. */
import type { Element } from 'hast';
import { idsOf, missingId, type IdsByRoute } from '#hardkopy/internal/check/check-id.ts';
import { urlsInCss } from '#hardkopy/internal/check/check-stylesheet.ts';
import { lookUp, urlOfPage } from '#hardkopy/internal/site/look-up.ts';
import type { Problem, RenderedPage, Site } from '#hardkopy/internal/site/site-model.ts';
import { checkedElements } from '#hardkopy/internal/page/page-tree.ts';
import { likelyPlaces, madeFor, placeOfText, type SourcePlace } from '#hardkopy/internal/check/source-place.ts';
import type { SourceModel } from '#hardkopy/internal/source/source-model.ts';
import type { Made } from '#hardkopy/internal/page/written.ts';
import { pageLabel } from '#hardkopy/internal/site/routes.ts';

/** The attributes that hold an address, and the elements that they do it on. Hast
    names an attribute nearly as JSX does, so a message has the name that the author
    typed. */
const addressAttributes: Readonly<Record<string, readonly string[] | 'any'>> = {
  href: 'any',
  xLinkHref: 'any',
  src: 'any',
  poster: 'any',
  srcSet: 'any',
  imageSrcSet: 'any',
  style: 'any',
  formAction: 'any',
  // An element of the site's own can use these names for something else.
  action: ['form'],
  data: ['object'],
};

/** One image of a srcset: a URL, and then the size it is for, if it has one. A
    comma ends the image and can also be part of its URL, as in a data: URI, so
    the URL runs to the next space and only a comma at its very end is not in
    it. */
const srcsetImages = /[\s,]*(\S*[^\s,])(?:,|\s+[^,]*|$)/g;

/** The name of a <meta> whose content is an address, as in og:image, og:video:secure_url
    and twitter:player. Another website reads those to show a link to the page. */
const metaWithAddress = /^(?:og|twitter):.*(?:image|url|src|video|audio|player|stream)$/i;
/** The content of <meta http-equiv="refresh">: '0;url=/pricing'. */
const refreshAddress = /^[\d.\s]*[;,\s]\s*url\s*=\s*["']?([^"']*)/i;

/** The addresses in one attribute. There are none in most of them. */
function addressesIn(element: Element, attribute: string, value: string): string[] {
  const { tagName } = element;
  if (tagName === 'meta' && attribute === 'content') return addressesInMeta(element, value);
  const elements = addressAttributes[attribute];
  if (elements === undefined || (elements !== 'any' && !elements.includes(tagName))) return [];
  switch (attribute) {
    case 'srcSet':
    case 'imageSrcSet':
      return [...value.matchAll(srcsetImages)].map((m) => m[1] ?? '');
    case 'style':
      return urlsInCss(value);
    default:
      return [value];
  }
}

function addressesInMeta({ properties }: Element, content: string): string[] {
  if (String(properties['httpEquiv']).toLowerCase() === 'refresh') {
    return [refreshAddress.exec(content)?.[1] ?? ''];
  }
  return metaWithAddress.test(String(properties['property'] ?? properties['name'])) ? [content] : [];
}

/** An address on a page, and where it is. */
interface Address {
  address: string;
  /** As a message names it: 'src of <img>'. A link's own address needs no more than
      'link'. */
  place: string;
}

function* addressesOn(elements: readonly Element[]): Generator<Address> {
  for (const element of elements) {
    const { tagName, properties, children } = element;
    for (const [attribute, property] of Object.entries(properties)) {
      const value = Array.isArray(property) ? property.join(' ') : property;
      if (typeof value !== 'string') continue;
      const isLink = attribute === 'href' && (tagName === 'a' || tagName === 'area');
      const place = isLink ? 'link' : `${attribute} of <${tagName}>`;
      for (const address of addressesIn(element, attribute, value)) yield { address, place };
    }
    if (tagName !== 'style') continue;
    const css = children.map((child) => ('value' in child ? child.value : '')).join('');
    for (const address of urlsInCss(css)) yield { address, place: '<style>' };
  }
}

/** With one, every address on the page would have to be looked up from there. */
const whyNoBase =
  'changes where the other addresses on the page lead, and a link to a #fragment too — take it out, and ' +
  'write each address in full. A site in a folder of its domain gives the folder in canonicalBase';

export function checkAddresses(site: Site, pages: readonly RenderedPage[], source: SourceModel): Problem[] {
  const idsByRoute = idsOf(pages);
  return pages.flatMap((page) => {
    const written = writtenAddresses(site, page);
    // TSX can make an element that never gets onto the page, and a transform can change one.
    // What isn't on the page is no mistake.
    const onPage = new Map([...addressesOn(checkedElements(page.tree))].map((it) => [it.address, it]));
    return [...onPage].flatMap(([address, found]) => {
      const wrote = written.get(address);
      const problem =
        wrote === undefined
          ? problemWith(site, page, idsByRoute, found, () => likelyPlaces(site, source, page, address))
          : problemWith(site, page, idsByRoute, wrote, () => placeOfText(site, source, page, wrote.elements, address));
      return problem ?? [];
    });
  });
}

/** The addresses that TSX and markdown give to an element of a page, and those elements. The
    page has others too, such as those in raw HTML, or from a rehype plugin. */
function writtenAddresses(site: Site, page: RenderedPage): Map<string, Address & { elements: Made[] }> {
  const written = new Map<string, Address & { elements: Made[] }>();
  for (const made of madeFor(site, page.written)) {
    if (made.tag === undefined) continue;
    for (const { address, place } of addressesOn([asInTree(made.tag, made.props)])) {
      written.set(address, { address, place, elements: [...(written.get(address)?.elements ?? []), made] });
    }
  }
  return written;
}

/** An element of TSX as the tree has it, with what addressesOn looks at. */
function asInTree(tagName: string, props: Made['props']): Element {
  const properties: Element['properties'] = {};
  for (const [name, value] of Object.entries(props)) {
    if (typeof value === 'string') properties[name === 'xlinkHref' ? 'xLinkHref' : name] = value;
    else if (name === 'style' && value !== null) properties[name] = Object.values(value as object).join(';');
  }
  return { type: 'element', tagName, properties, children: [] };
}

function problemWith(
  site: Site,
  page: RenderedPage,
  idsByRoute: IdsByRoute,
  { address, place }: Address,
  sourceOf: () => SourcePlace,
): Problem | undefined {
  const isLink = place === 'link';
  const isFragment = address === '' || address.startsWith('#');
  // Dev gives a page the source of its scripts and stylesheets, which isn't in the model.
  const isCompiled = page.loads.scripts.includes(address) || page.loads.stylesheets.includes(address);
  // Anything but a link, such as a drawing or a form, means its own page by that.
  if (isCompiled || (isFragment && !isLink)) return undefined;
  const from = urlOfPage(site, page);
  const problem =
    place === 'href of <base>'
      ? whyNoBase
      : isLink
        ? whyWrongLink(site, address, from, idsByRoute, page)
        : lookUp(site, address, from).problem;
  if (problem === undefined) return undefined;
  const subject = isLink ? linkName(address, page) : `${address} in the ${place}`;
  return { where: pageLabel(page), what: `${subject} ${problem}`, place: sourceOf() };
}

/** What's wrong with a link, down to the id that its #fragment names. */
export function whyWrongLink(
  site: Site,
  address: string,
  from: URL | undefined,
  idsByRoute: IdsByRoute,
  page?: RenderedPage,
): string | undefined {
  const found = lookUp(site, address, from);
  return found.problem ?? missingId(address, found, idsByRoute, page);
}

/** What a message calls a link. One from markdown has its file's name. */
export function linkName(address: string, { markdownLinks }: Pick<RenderedPage, 'markdownLinks'>): string {
  const names = new Set(markdownLinks.filter(({ href }) => href === address).map(({ name }) => name));
  return [...names].join(' and ') || `link ${address}`;
}
