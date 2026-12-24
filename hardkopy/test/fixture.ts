/* Locating and compiling the fixture sites under fixture/.

   A fixture is a site, so these helpers call the two verbs its own script/
   would — tooling/prepare.ts then tooling/build.ts. There is no test-only path
   into Hardkopy (doc/code/testing.md). */
import { cp, rm } from 'node:fs/promises';
import { dirname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, type HighlightPolicy } from '#hardkopy/tooling/build.ts';
import { prepare } from '#hardkopy/tooling/prepare.ts';

const testDir = dirname(fileURLToPath(import.meta.url));

/** Absolute root of one fixture site. */
export const fixtureRoot = (name: string): string => resolve(testDir, 'fixture', name);

/** A site's stand-in for the local asset store (the real site's
    asset-store/). Only fixtures with store assets have the directory; a test
    that wants it mirrored passes it explicitly, as the site's own script/
    would. */
export const storeOf = (root: string): string => resolve(root, 'store');

/** The default policy loads a theme and no grammars: grammars are the
    expensive part, and only a fixture that highlights should pay for them —
    by passing its own policy. */
const noGrammars: HighlightPolicy = { theme: 'github-light', langs: [] };

/** A fixture's stand-ins for the facts a real site keeps in src/site.ts. They
    arrive from the test rather than from a fixture file because the test is
    what stands in for the site's own script/ passing them to the verbs. */
export interface SiteFacts {
  assetStore?: string;
  highlight?: HighlightPolicy;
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

/** prepare() then build(), the sequence `npm run build` runs. */
export async function buildSite(root: string, facts: SiteFacts = {}): Promise<void> {
  await prepareSite(root, facts);
  await build({
    root,
    highlight: facts.highlight ?? noGrammars,
    sitemap: 'src/sitemap.tsx',
    ...(facts.canonicalBase === undefined ? {} : { canonicalBase: facts.canonicalBase }),
    ...(facts.robots === undefined ? {} : { robots: facts.robots }),
  });
}

/** Returns the site root, so a caller can read out/site/ off it. */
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
