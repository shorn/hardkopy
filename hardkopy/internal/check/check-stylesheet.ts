/* Checks every address in a stylesheet, whether the build made the stylesheet or it
   comes from public/.

   Vite resolves and emits the ones it can, but treats an unresolvable ref as a
   warning (vite 8.0.16): it survives verbatim into the emitted css and 404s in
   a reader's browser. goal.md's failure contract says a dangling reference is fatal at
   build, so this is the gap that has to be closed by hand. */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { normalizePath, type Plugin } from 'vite';
import { fullUrl, readAddress } from '#hardkopy/internal/site/address.ts';
import { isRelative, lookUp } from '#hardkopy/internal/site/look-up.ts';
import type { Problem, Site } from '#hardkopy/internal/site/site-model.ts';

/** Refuses a url() with a % that isn't part of an escape, before Vite reads the stylesheet. Vite
    stops at one with 'URI malformed', and doesn't say which url() it is (vite 8.0.16). It never
    gives a plugin a stylesheet that another one imports with @import, so that message can still
    appear for one of those. */
export function malformedUrlPlugin(root: string): Plugin {
  return {
    name: 'hardkopy-malformed-url',
    enforce: 'pre',
    transform(css, id) {
      if (!/\.css(?:$|\?)/.test(id)) return null;
      const malformed = findUrls(css).find(({ ref }) => !ref.startsWith('data:') && readAddress(ref) === undefined);
      if (malformed === undefined) return null;
      throw new Error(
        `${normalizePath(relative(root, id.split('?')[0]!))}:${malformed.line}: url(${malformed.ref}) has a % that ` +
          "isn't part of an escape such as %20 — write %25 for a %",
      );
    },
  };
}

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
      const place = origin === 'compiled' ? { known: writtenIn(site, ref) } : undefined;
      problems.push({ where: file, what: `url(${ref}) ${problem}`, place });
    }
  }
  return problems;
}

/** Where the site's own stylesheets have a url() that's in a compiled one. A relative one is left
    out if it's fine there, because then it's another that isn't. */
function writtenIn({ root }: Site, ref: string): string[] {
  const src = join(root, 'src');
  return readdirSync(src, { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith('.css'))
    .filter((file) => !isRelative(ref) || !existsSync(join(src, dirname(file), ref)))
    .flatMap((file) =>
      findUrls(readFileSync(join(src, file), 'utf8'))
        .filter((url) => url.ref === ref)
        .map(({ line }) => `src/${normalizePath(file)}:${line}`),
    );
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
export const urlsInCss = (css: string): string[] => findUrls(css).map(({ ref }) => ref);

/** The same, and the line that each is on. */
function findUrls(css: string): { ref: string; line: number }[] {
  return [...css.matchAll(cssUrls)]
    .map((match) => ({ quoted: match[1] ?? match[2] ?? '', line: css.slice(0, match.index).split('\n').length }))
    .map(({ quoted, line }) => ({ ref: withoutEscapes(/^["']/.test(quoted) ? quoted.slice(1, -1) : quoted), line }))
    .filter(({ ref }) => ref !== '');
}

/** An escape is a backslash and then a character, or its code in hex and maybe a
    space. A backslash at the end of a line only joins it to the next one. */
const withoutEscapes = (ref: string): string =>
  ref.replace(/\\(?:([0-9a-f]{1,6})\s?|\n|([^]))/gi, (_, code?: string, character = '') =>
    code === undefined ? character : String.fromCodePoint(parseInt(code, 16)),
  );
