/* Where something that's wrong comes from in the site's source, as well as a build can say
   without working out what the code does.

   What's known and what's only likely are never mixed. A text that happens to be the same
   is only good enough for a guess. */
import { existsSync, readFileSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import { normalizePath } from 'vite';
import type { Element } from 'hast';
import type { RenderedPage, Site } from '#hardkopy/internal/site/site-model.ts';
import { usedBy, usedBySitemap, type SourceModel } from '#hardkopy/internal/source/source-model.ts';
import { writtenOutsidePages, type Made, type Written, type WrittenAt } from '#hardkopy/internal/page/written.ts';

/** Each is a line of a message, such as 'src/home.tsx:12'. */
export interface SourcePlace {
  /** Where the mistake is. */
  known?: readonly string[];
  /** The element that has the mistake, if the mistake itself isn't written there. */
  element?: readonly string[];
  /** Where a component was given it. */
  passedIn?: readonly string[];
  /** The most likely comes first. */
  guesses?: readonly string[];
}

type Page = Pick<RenderedPage, 'src' | 'written'>;

const MOST_GUESSES = 3;
/** How far below its start tag an attribute of an element is looked for. */
const LONGEST_TAG = 12;

/** Everything that TSX made for a page, or for all of them. Without what isn't the site's own,
    which its author can't change. */
export const madeFor = ({ root }: Site, { made }: Written): Made[] =>
  [...made, ...writtenOutsidePages.made].filter(({ file }) => normalizePath(file).startsWith(`${normalizePath(root)}/src/`));

/** For an address, an id or another text that's an attribute of these elements. */
export function placeOfText(site: Site, source: SourceModel, page: Page, elements: readonly Made[], text: string): SourcePlace {
  const links = page.written.links.filter(({ href }) => href === text);
  const known: WrittenAt[] = [...links];
  const others: Made[] = [];
  for (const element of elements) {
    const line = lineInTag(site.root, element, text);
    if (line !== undefined) known.push({ file: element.file, line });
    // The element of a link in markdown is in the site's md-vocabulary.
    else if (links.length === 0) others.push(element);
  }
  if (others.length === 0) return { known: placesOf(site, known) };
  return {
    known: placesOf(site, known),
    element: distinct(others.map((it) => `the <${it.tag}> is at ${showOne(site, it)}`)),
    ...likelyPlaces(site, source, page, text),
  };
}

/** For an element on a page. It's known if TSX made as many like it as there are. */
export function placeOfElement(site: Site, page: Page, element: Element, all: readonly Element[]): SourcePlace {
  const { href } = element.properties;
  const links = page.written.links.filter((link) => element.tagName === 'a' && link.href === href);
  if (links.length > 0) return { known: placesOf(site, links) };
  const look = looksOf(element.tagName, element.properties);
  const made = madeFor(site, page.written).filter(({ tag, props }) => tag !== undefined && looksOf(tag, props) === look);
  const places = placesOf(site, made);
  const isCertain = places.length === 1 && made.length === all.filter((it) => looksOf(it.tagName, it.properties) === look).length;
  return isCertain ? { known: places } : { guesses: firstFew(placesOf(site, made, true)) };
}

/** What tells one element from another. A transform can add the other attributes. */
const looksOf = (tag: string, props: Readonly<Record<string, unknown>>): string =>
  JSON.stringify([tag, ...['id', 'className', 'href', 'src', 'alt', 'title'].map((name) => [props[name] ?? ''].flat().join(' '))]);

/** For a text that no element is known to have been given, or was given by some other code. */
export function likelyPlaces(site: Site, source: SourceModel, page: Page, text: string): SourcePlace {
  const components = madeFor(site, page.written).filter(({ tag, props }) => tag === undefined && Object.values(props).includes(text));
  const typed: WrittenAt[] = [];
  const passedIn: WrittenAt[] = [];
  for (const component of components) {
    const line = lineInTag(site.root, component, text);
    if (line === undefined) passedIn.push(component);
    else typed.push({ file: component.file, line });
  }
  const files = usedBy(source, page, everyPage(site));
  return {
    passedIn: placesOf(site, passedIn, true),
    guesses: firstFew(placesOf(site, [...typed, ...typedIn(site, files, text)], true)),
  };
}

/** For what the sitemap says itself, such as a feed's entries. */
export const likelyInSitemap = (site: Site, source: SourceModel, text: string): SourcePlace => ({
  guesses: firstFew(placesOf(site, typedIn(site, usedBySitemap(source, everyPage(site)), text), true)),
});

const everyPage = ({ pages, notFound }: Site): { src: string }[] => (notFound === undefined ? [...pages] : [...pages, notFound]);

const firstFew = (guesses: readonly string[]): readonly string[] =>
  guesses.length > MOST_GUESSES
    ? [...guesses.slice(0, MOST_GUESSES), `and ${guesses.length - MOST_GUESSES} more places that have it`]
    : guesses;

/** The lines of code that have a text in quotes. If none does, those that have the last part of
    an address, because the rest is often put in front of it. */
function typedIn({ root, byAddress }: Site, files: readonly string[], text: string): WrittenAt[] {
  const code = files.filter((file) => /\.[jt]sx?$/.test(file));
  const linesWith = (pattern: RegExp): WrittenAt[] =>
    code.flatMap((file) =>
      linesOf(root, file).flatMap((line, i) => (isCode(line) && pattern.test(line) ? { file, line: i + 1 } : [])),
    );
  // An address can be a part of what's in the quotes, as in a srcset. A word is in too many texts.
  const [before, after] = text.includes('/') ? ['["\'`(,\\s]', '["\'`),\\s]'] : ['["\'`]', '["\'`]'];
  const whole = linesWith(new RegExp(`${before}${escapeRegExp(text)}${after}`));
  const last = text.split(/[?#]/)[0]?.split('/').findLast((part) => part.length > 2);
  if (whole.length > 0 || last === undefined) return whole;
  // On its own, '/two' is an address too, and one that's right isn't the mistake.
  const slash = byAddress.has(`/${last}`) ? '' : '/?';
  return linesWith(new RegExp(`["'\`]${slash}${escapeRegExp(last)}["'\`]`));
}

/** The lines of a source file. None if it's gone, as can happen in dev. */
function linesOf(root: string, file: string): readonly string[] {
  const path = resolve(root, file);
  return existsSync(path) ? readFileSync(path, 'utf8').split('\n') : [];
}

const isCode = (line: string): boolean => !/^\s*(?:\/\/|\/?\*|import\b)/.test(line);

const escapeRegExp = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The line of an element's start tag that has a text. Where the tag ends isn't known, but the
    next element isn't part of it. */
function lineInTag(root: string, { file, line }: WrittenAt, text: string): number | undefined {
  const lines = linesOf(root, file).slice(line - 1, line - 1 + LONGEST_TAG);
  const next = lines.findIndex((it, i) => i > 0 && /^\s*<\w/.test(it));
  // After a quote, so that it isn't what the element has in it.
  const whole = new RegExp(`["'\`](?:[^"'\`{}>]*[^"'\`{}>\\w/-])?${escapeRegExp(text)}(?![\\w/-])`);
  const at = (next === -1 ? lines : lines.slice(0, next)).findIndex((it) => whole.test(it));
  return at === -1 ? undefined : line + at;
}

/** Each place as a message has it, and with the text of its line if that helps to judge it. */
export function placesOf(site: Site, places: readonly WrittenAt[], withText = false): string[] {
  return distinct(places.map((place) => showOne(site, place, withText)));
}

function showOne({ root }: Site, { file, line }: WrittenAt, withText = false): string {
  const path = normalizePath(file.startsWith('src/') ? file : relative(root, file));
  const text = withText ? (linesOf(root, file)[line - 1] ?? '').trim() : '';
  return `${path}:${line}${text === '' ? '' : `   ${text.length > 80 ? `${text.slice(0, 79)}…` : text}`}`;
}

const distinct = (all: readonly string[]): string[] => [...new Set(all)];
