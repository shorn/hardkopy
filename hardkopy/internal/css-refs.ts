/* Makes a dangling css `url()` fatal.

   Vite resolves and emits the ones it can, but treats an unresolvable ref as a
   warning (vite 8.0.16): it survives verbatim into the emitted css and 404s in
   a reader's browser. goal.md's failure contract says a dangling reference is fatal at
   build, so this is the gap that has to be closed by hand. Every url() must be
   external or point at a file the bundle emitted. */
import { access, readdir, readFile } from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';

export async function assertCssRefsResolve(clientDir: string): Promise<void> {
  const entries = await readdir(clientDir, { withFileTypes: true, recursive: true });
  const cssFiles = entries
    .filter((e) => e.isFile() && e.name.endsWith('.css'))
    .map((e) => join(e.parentPath, e.name));
  const dangling: string[] = [];
  for (const file of cssFiles) {
    const content = await readFile(file, 'utf8');
    for (const m of content.matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)"'\s]+))\s*\)/g)) {
      const ref = (m[1] ?? m[2] ?? m[3] ?? '').trim();
      if (
        ref === '' || ref.startsWith('data:') || ref.startsWith('http:') ||
        ref.startsWith('https:') || ref.startsWith('//') || ref.startsWith('#')
      ) continue;
      const path = ref.split(/[?#]/)[0] ?? '';
      // Absolute refs are dist-relative (clientDir); relative refs resolve
      // against the css file itself, exactly as a browser would.
      const target = path.startsWith('/')
        ? join(clientDir, path)
        : resolve(dirname(file), path);
      const exists = await access(target).then(() => true, () => false);
      if (!exists) dangling.push(`${basename(file)}: url(${ref})`);
    }
  }
  if (dangling.length > 0) {
    throw new Error(
      `dangling css url() refs (a dangling reference is fatal at build — goal.md):\n  ${dangling.join('\n  ')}`,
    );
  }
}
