/* Checks every address in a stylesheet, whether the build made the stylesheet or it
   comes from public/.

   Vite resolves and emits the ones it can, but treats an unresolvable ref as a
   warning (vite 8.0.16): it survives verbatim into the emitted css and 404s in
   a reader's browser. goal.md's failure contract says a dangling reference is fatal at
   build, so this is the gap that has to be closed by hand. */
import { readFileSync } from 'node:fs';
import { fullUrl } from '#hardkopy/internal/address.ts';
import { isRelative, lookUp } from '#hardkopy/internal/look-up.ts';
import type { Problem, Site } from '#hardkopy/internal/model.ts';

export function checkStylesheets(site: Site): Problem[] {
  const problems: Problem[] = [];
  for (const { file, address, content, origin } of site.files) {
    if (!file.endsWith('.css') || !('copyOf' in content)) continue;
    const from = fullUrl(address, site.addresses[0]);
    for (const ref of urlsInCss(readFileSync(content.copyOf, 'utf8'))) {
      const found = lookUp(site, ref, from);
      if (found.problem === undefined) continue;
      // Vite would have changed a relative one to an address if it had found the file.
      const problem = origin === 'compiled' && isRelative(ref) ? noSuchSource : found.problem;
      problems.push({ where: file, what: `url(${ref}) ${problem}` });
    }
  }
  return problems;
}

const noSuchSource =
  "names no file, as a path from the stylesheet that it's written in — write the path of a file " +
  'in src/ or out/asset-root/, or the address of one in public/, such as /logo.svg';

/** A string in css, with its quotes. A backslash can be in front of any character. */
const cssString = /"(?:[^"\\]|\\[^])*"|'(?:[^'\\]|\\[^])*'/.source;
/** What's in a url() without quotes. Each character fits in one way only. If one fitted
    in two, a url() that never closes would take twice as long for each of them. */
const cssBareUrl = /(?:[^"'()\\\s]|\\[^])*/.source;
/** Finds every url() and @import. It takes in each comment and each other string
    as well, so that it doesn't find a url() inside one. */
const cssUrls = new RegExp(
  String.raw`/\*[^]*?\*/|url\(\s*(${cssString}|${cssBareUrl})\s*\)|@import\s*(${cssString})|${cssString}`,
  'gi',
);

/** The addresses in a stylesheet or a style attribute, as a browser reads them. */
export function urlsInCss(css: string): string[] {
  return [...css.matchAll(cssUrls)]
    .map((match) => match[1] ?? match[2] ?? '')
    .map((ref) => withoutEscapes(/^["']/.test(ref) ? ref.slice(1, -1) : ref))
    .filter((ref) => ref !== '');
}

/** An escape is a backslash and then a character, or its code in hex and maybe a
    space. A backslash at the end of a line only joins it to the next one. */
const withoutEscapes = (ref: string): string =>
  ref.replace(/\\(?:([0-9a-f]{1,6})\s?|\n|([^]))/gi, (_, code?: string, character = '') =>
    code === undefined ? character : String.fromCodePoint(parseInt(code, 16)),
  );
