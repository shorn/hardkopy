/* Locating and compiling the fixtures under fixture/.

   A fixture stands in for a consumer-project, so these helpers call the two verbs
   its own script/ would — tooling/prepare.ts then tooling/build.ts — but for one step
   of the second: they don't have tsc check the fixture. That's in check-types.test.ts
   (doc/code/testing.md says why). */
import { cp, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSite as buildUntyped } from '#hardkopy/internal/build/build-site.ts';
import { prepare } from '#hardkopy/tooling/prepare.ts';

const testDir = dirname(fileURLToPath(import.meta.url));

/** Absolute root of one fixture. */
export const fixtureRoot = (name: string): string => resolve(testDir, 'fixture', name);

/** A fixture's stand-in for the local asset store (a real consumer-project's
    asset-store/). Only fixtures with store assets have the directory; a test
    that wants it mirrored passes it explicitly, as a consumer-project's own
    script/ would. */
export const storeOf = (root: string): string => resolve(root, 'store');

/** A fixture's stand-ins for the facts a real consumer-project keeps in
    src/site.ts. They arrive from the test rather than from a fixture file because
    the test is what stands in for the consumer-project's own script/ passing them
    to the verbs. */
export interface SiteFacts {
  assetStore?: string;
  canonicalBase?: string;
  robots?: string;
}

/** The stage and sidecar phases. Separate from the build because the stage
    contract is refused here, before a build exists to refuse it. */
export async function prepareSite(root: string, facts: SiteFacts = {}): Promise<void> {
  await prepare({
    root,
    ...(facts.assetStore === undefined ? {} : { assetStore: facts.assetStore }),
  });
}

/** prepare() then build(), the sequence `npm run build` runs, without tsc. */
export async function buildSite(root: string, facts: SiteFacts = {}): Promise<void> {
  await prepareSite(root, facts);
  await buildUntyped({
    root,
    sitemap: 'src/sitemap.tsx',
    ...(facts.canonicalBase === undefined ? {} : { canonicalBase: facts.canonicalBase }),
    ...(facts.robots === undefined ? {} : { robots: facts.robots }),
  });
}

/** Returns the fixture's root, so a caller can read out/site/ off it. */
export async function buildFixture(name: string, facts: SiteFacts = {}): Promise<string> {
  const root = fixtureRoot(name);
  await buildSite(root, facts);
  return root;
}

/** A throwaway copy of a fixture, under a machine-owned dir.

    A committed fixture is an input, and out/ is the only path under one a run
    may write. Any test whose phases write elsewhere in the tree drives a copy
    instead: the dev family edits source. Beyond keeping inputs pristine, the
    copy is what keeps runs independent — a run that dies mid-test, or leaves
    stale machine state a later assertion would read, cannot reach the fixture
    the next run starts from. The fixture's own build output is skipped, since
    the copy builds itself. */
export async function workingCopy(name: string): Promise<string> {
  const source = fixtureRoot(name);
  const root = resolve(testDir, 'out', name);
  await rm(root, { recursive: true, force: true });
  await cp(source, root, {
    recursive: true,
    filter: (src) => relative(source, src).split(sep)[0] !== 'out',
  });
  return root;
}

/** Changes the sitemap of a workingCopy, by replacing one piece of text in it. */
export async function editSitemap(root: string, from: string, to: string): Promise<void> {
  const file = join(root, 'src', 'sitemap.tsx');
  const source = await readFile(file, 'utf8');
  if (!source.includes(from)) throw new Error(`${file} doesn't have this in it: ${from}`);
  await writeFile(file, source.replace(from, to), 'utf8');
}

/** What a refusal says is wrong, a line for each. The lines that say where each mistake is in
    the source are further in, and are for source-place.test.ts to look at. */
export const problemsIn = (refusal: string): string[] => refusal.split('\n').filter((line) => /^ {0,2}\S/.test(line));
