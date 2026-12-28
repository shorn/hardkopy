/* Checks what every link and every other address on a page leads to, down to the id
   that a #fragment names. It takes every rendered page, because the ids are only known
   then.

   It doesn't look inside a script or a comment, or at an address that no reader would
   miss, such as the cite of a <blockquote>. */
import type { Element } from 'hast';
import { idsOf, missingId, type IdsByRoute } from '#hardkopy/internal/check-id.ts';
import { urlsInCss } from '#hardkopy/internal/check-stylesheet.ts';
import { lookUp, urlOfPage } from '#hardkopy/internal/look-up.ts';
import type { Problem, RenderedPage, Site } from '#hardkopy/internal/model.ts';
import { checkedElements } from '#hardkopy/internal/page-tree.ts';
import { pageLabel } from '#hardkopy/internal/routes.ts';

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
interface Written {
  address: string;
  /** As a message names it: 'src of <img>'. A link's own address needs no more than
      'link'. */
  place: string;
}

function* addressesOn(elements: readonly Element[]): Generator<Written> {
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

export function checkAddresses(site: Site, pages: readonly RenderedPage[]): Problem[] {
  const idsByRoute = idsOf(pages);
  return pages.flatMap((page) => addressProblems(site, page, idsByRoute));
}

function addressProblems(site: Site, page: RenderedPage, idsByRoute: IdsByRoute): Problem[] {
  const elements = checkedElements(page.tree);
  const from = urlOfPage(site, page);
  // Dev gives a page the source of its scripts, which aren't in the model.
  const bundleAssets = new Set([...page.assets.scripts, ...page.assets.stylesheets]);
  // One for each address, naming the last place that has it. React writes a preload
  // <link> of its own above an <img> (react-dom 19.2.7), and the author would look
  // for that link in vain.
  const problems = new Map<string, Problem>();
  for (const { address, place } of addressesOn(elements)) {
    const isLink = place === 'link';
    const isFragment = address === '' || address.startsWith('#');
    // Anything but a link, such as a drawing or a form, means its own page by that.
    if (bundleAssets.has(address) || (isFragment && !isLink)) continue;
    const problem =
      place === 'href of <base>'
        ? whyNoBase
        : isLink
          ? whyWrongLink(site, address, from, idsByRoute, page)
          : lookUp(site, address, from).problem;
    if (problem === undefined) continue;
    const subject = isLink ? linkName(address, page) : `${address} in the ${place}`;
    problems.set(address, { where: pageLabel(page), what: `${subject} ${problem}` });
  }
  return [...problems.values()];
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
