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

/* Co-existence on one page: the vanilla chrome island and the article's own
   framework island both respond, on both pages. Each activation is proven by
   a state change, since the markup is in the HTML either way. */
test("site chrome and the article's island activate beside each other", async ({ page }) => {
  const articles = [
    { route: '/react', island: 'ReactCounter', before: 'react count: 10', after: 'react count: 11' },
    { route: '/preact', island: 'PreactCounter', before: 'preact count: 20', after: 'preact count: 21' },
  ];
  for (const { route, island, before, after } of articles) {
    await page.goto(`${server.url}${route}`);

    const chrome = page.locator('[data-island="Chrome"]');
    await chrome.getByRole('button').click();
    await expect(chrome).toHaveAttribute('data-open', 'true');

    const counter = page.locator(`[data-island="${island}"]`).getByRole('button');
    await expect(counter).toHaveText(before);
    await counter.click();
    await expect(counter).toHaveText(after);
  }
});

/** A page's declared scripts, read off its built html: its bundles in
    order, which is what lets the test below tell the shared site bundle from
    each article's own. */
async function declaredScripts(outFile: string): Promise<string[]> {
  const html = await readFile(join(root, 'out', 'site', outFile), 'utf8');
  return [...html.matchAll(/<script type="module" src="([^"]+)"/g)].map((m) => m[1]!);
}

/* Independence: each page fetches everything its bundles declare and never
   the other article's bundle. The set arithmetic is pinned first, so a fixture
   edit that collapses the bundles fails naming that rather than as a vacuous
   pass (doc/code/testability-guide.md on reaching the condition under test). */
test("a page fetches its own framework's bundle and not the other article's", async ({ page }) => {
  const react = await declaredScripts('react.html');
  const preact = await declaredScripts('preact.html');
  const reactOwn = react.filter((s) => !preact.includes(s));
  const preactOwn = preact.filter((s) => !react.includes(s));
  expect(react.filter((s) => preact.includes(s))).toHaveLength(1); // the site bundle
  expect(reactOwn).toHaveLength(1);
  expect(preactOwn).toHaveLength(1);

  const fetched = new Set<string>();
  page.on('request', (req) => {
    if (req.resourceType() === 'script') fetched.add(new URL(req.url()).pathname);
  });

  const loads = [
    { route: '/react', heading: 'React article', declared: react, foreign: preactOwn },
    { route: '/preact', heading: 'Preact article', declared: preact, foreign: reactOwn },
  ];
  for (const { route, heading, declared, foreign } of loads) {
    fetched.clear();
    await page.goto(`${server.url}${route}`);
    await expect(page.getByRole('heading', { name: heading })).toBeVisible();

    for (const script of declared) expect(fetched).toContain(script);
    for (const script of foreign) expect(fetched).not.toContain(script);
  }
});
