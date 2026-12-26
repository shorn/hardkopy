/* Makes a dangling css `url()` fatal.

   Vite resolves and emits the ones it can, but treats an unresolvable ref as a
   warning (vite 8.4.6): it survives verbatim into the emitted css and 404s in
   a reader's browser. goal.md's failure contract says a dangling reference is fatal at
   build, so this is the gap that has to be closed by hand. Every url() must be
   external or point at a file the bundle emitted. */
import { access, readdir, readFile } from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';
import { decodePath, withoutPrefix } from '#hardkopy/internal/address.ts';

/** A url(), whose address can be in quotes. A character with a backslash in front
    doesn't end it. */
const URL_RE = /url\(\s*(?:"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)'|((?:[^)"'\s\\]|\\.)+))\s*\)/gs;

/** The minifier escapes the brackets in a name such as `hero (1).png` (vite
    8.4.6). A CSS escape is a character, or the number of one. */
const withoutEscapes = (text: string): string =>
  text.replace(/\\(?:([0-9a-f]{1,6})\s?|(.))/gis, (_escape, hex?: string, character?: string) =>
    hex === undefined ? (character ?? '') : String.fromCodePoint(parseInt(hex, 16)),
  );

/** The emitted file that a url() names, as a browser would find it: a relative
    one from the css file, and an absolute one from the root of the domain.
    Undefined for an absolute one that lacks the site's prefix, because that is
    a URL outside the site. */
function emittedFile(
  path: string,
  cssFile: string,
  clientDir: string,
  prefix: string,
): string | undefined {
  if (!path.startsWith('/')) return resolve(dirname(cssFile), path);
  const inSite = withoutPrefix(path, prefix);
  return inSite === undefined ? undefined : join(clientDir, inSite);
}

export async function assertCssRefsResolve(clientDir: string, prefix: string): Promise<void> {
  const entries = await readdir(clientDir, { withFileTypes: true, recursive: true });
  const cssFiles = entries
    .filter((e) => e.isFile() && e.name.endsWith('.css'))
    .map((e) => join(e.parentPath, e.name));
  const dangling: string[] = [];
  for (const file of cssFiles) {
    const content = await readFile(file, 'utf8');
    for (const m of content.matchAll(URL_RE)) {
      const ref = withoutEscapes(m[1] ?? m[2] ?? m[3] ?? '').trim();
      if (
        ref === '' || ref.startsWith('data:') || ref.startsWith('http:') ||
        ref.startsWith('https:') || ref.startsWith('//') || ref.startsWith('#')
      ) continue;
      const path = decodePath(ref.split(/[?#]/)[0] ?? '');
      const target = emittedFile(path, file, clientDir, prefix);
      const exists =
        target !== undefined && (await access(target).then(() => true, () => false));
      if (!exists) dangling.push(`${basename(file)}: url(${ref})`);
    }
  }
  if (dangling.length > 0) {
    throw new Error(
      `dangling css url() refs, which name no file that the build emitted:\n  ${dangling.join('\n  ')}`,
    );
  }
}
