/* design/goal.md's "choices co-exist": client tech is choosable per article,
   and site chrome and each article's choice load independently. Artifact
   family — the frameworks fixture built and served by preview, because only
   a browser fetching the built files can show what a page loads and what
   runs beside what (doc/code/testing.md). */
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { buildFixture } from './fixture.ts';
import { startPreview, type FixtureServer } from './server.ts';

let root: string;
let server: FixtureServer;

test.beforeAll(async () => {
  root = await buildFixture('frameworks');
  server = await startPreview(root);
});

test.afterAll(async () => {
  await server.stop();
});

/* Co-existence on one page: the layout's island without a framework and the article's own
   one both respond, on both pages. That they run is proven by
   a state change, since the markup is in the HTML either way. */
test("site chrome and the article's island work beside each other", async ({ page }) => {
  const articles = [
    { route: '/react', island: 'hydrateReactCounter', before: 'react count: 10', after: 'react count: 11' },
    { route: '/preact', island: 'hydratePreactCounter', before: 'preact count: 20', after: 'preact count: 21' },
  ];
  for (const { route, island, before, after } of articles) {
    // An island's script is only asked for once the page's own has run.
    await page.goto(`${server.url}${route}`, { waitUntil: 'networkidle' });

    const chrome = page.locator('[data-island="toggleChrome"]');
    await chrome.getByRole('button').click();
    await expect(chrome).toHaveAttribute('data-open', 'true');

    const counter = page.locator(`[data-island="${island}"]`).getByRole('button');
    await expect(counter).toHaveText(before);
    await counter.click();
    await expect(counter).toHaveText(after);
  }
});

/** The scripts of a page's islands, by the name of each island's function. */
async function scriptsIn(outFile: string): Promise<Map<string, string>> {
  const html = await readFile(join(root, 'out', 'site', outFile), 'utf8');
  return new Map([...html.matchAll(/data-island="(\w+)"[^>]* data-script="([^"]+)"/g)].map((m) => [m[1]!, m[2]!]));
}

/* Independence: each page fetches its own islands' scripts and never the other article's.
   What each page has is pinned first, so a fixture edit that loses an island fails naming
   that rather than as a vacuous pass (doc/code/testability-guide.md on reaching the
   condition under test). */
test("a page fetches its own framework and not the other article's", async ({ page }) => {
  const react = await scriptsIn('react.html');
  const preact = await scriptsIn('preact.html');
  expect([...react.keys()]).toEqual(['toggleChrome', 'hydrateReactCounter']);
  expect([...preact.keys()]).toEqual(['toggleChrome', 'hydratePreactCounter']);

  const fetched = new Set<string>();
  page.on('request', (req) => {
    if (req.resourceType() === 'script') fetched.add(new URL(req.url()).pathname);
  });

  const loads = [
    { route: '/react', heading: 'React article', own: react, foreign: preact.get('hydratePreactCounter') },
    { route: '/preact', heading: 'Preact article', own: preact, foreign: react.get('hydrateReactCounter') },
  ];
  for (const { route, heading, own, foreign } of loads) {
    fetched.clear();
    await page.goto(`${server.url}${route}`);
    await expect(page.getByRole('heading', { name: heading })).toBeVisible();

    for (const script of own.values()) await expect.poll(() => [...fetched]).toContain(script);
    expect(fetched).not.toContain(foreign);
  }
});
