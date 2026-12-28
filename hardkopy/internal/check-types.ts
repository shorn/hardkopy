/* Has the site's own tsc look for type errors, before the build does anything else. Vite
   compiles TypeScript without checking it, so a site with a type error would be
   published.

   tsc is a process of its own, started from the typescript package that the site
   installs. So it finds what `npx tsc` and the site's editor find, and Hardkopy doesn't
   depend on any version of the compiler's API.

   A site can have the code for the build and the code for a browser checked apart, each
   with its own types. Its tsconfig.json then has `references` to the others, and tsc only
   follows those with `-b`. With `-p` it leaves them out and says nothing (tsc 6.0.3). */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

export function checkTypes(root: string): void {
  const config = join(root, 'tsconfig.json');
  if (!existsSync(config)) {
    throw new Error(
      `[check] there's no tsconfig.json in ${root} — the build has tsc check the site, and that file says how`,
    );
  }
  // tsc writes a file of its own beside the tsconfig.json with -b, so that's only for a site
  // that needs it.
  const how = hasReferences(config) ? ['-b', config] : ['--noEmit', '-p', config];
  const { status, stdout, stderr, error } = spawnSync(
    process.execPath,
    [tscOf(root), ...how, '--pretty', 'false'],
    // From the root, so that tsc names each file as a path from there. A site can have more
    // errors than fit in node's default buffer.
    { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 },
  );
  if (error !== undefined) throw new Error(`[check] tsc couldn't run: ${error.message}`, { cause: error });
  if (status !== 0) throw new Error(`[check] tsc found mistakes in the site:\n${(stdout + stderr).trimEnd()}`);
}

/** A tsconfig.json can have comments in it, and node can't read those. If this only finds the
    word in a comment, tsc checks the same as it would have. */
const hasReferences = (config: string): boolean => /"references"\s*:/.test(readFileSync(config, 'utf8'));

/** The tsc that the site has installed, as a file that node can run. */
function tscOf(root: string): string {
  const require = createRequire(join(root, 'package.json'));
  let manifest: string;
  try {
    manifest = require.resolve('typescript/package.json');
  } catch (cause) {
    throw new Error(
      `[check] typescript isn't installed in ${root}, and the build has its tsc check the site — run \`npm install --save-dev typescript\``,
      { cause },
    );
  }
  const { bin } = require(manifest) as { bin: { tsc: string } };
  return join(dirname(manifest), bin.tsc);
}
