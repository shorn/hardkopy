/* Dev serves the declared fallbacks the artifact would — the notFound page
   for an unknown route (status 404, real page body), a redirect's stub for a
   retired URL — re-checks an md link when its target file moves, and shows what
   is wrong with a pack that the build would refuse. All visible only from a
   running dev server (doc/code/testing.md). Only the rename test edits source,
   so it drives a workingCopy, and the others drive their committed fixtures in
   place.

   One server at a time: the file's fixtures share the fixed dev port, so
   each describe owns its server's whole lifecycle. */
import { readdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { buildFixture, buildSite, fixtureRoot, workingCopy } from './fixture.ts';
import { startDev, startPreview, type FixtureServer } from './server.ts';

test.describe('declared notFound page', () => {
  let server: FixtureServer;

  test.beforeAll(async () => {
    server = await startDev(fixtureRoot('not-found'));
  });

  test.afterAll(async () => {
    await server.stop();
  });

  test('an unknown route serves the notFound page at 404', async () => {
    const res = await fetch(`${server.url}/no-such-page`);
    expect(res.status).toBe(404);
    expect(await res.text()).toContain('404 fixture page');
  });

  test('a declared route still serves at 200', async () => {
    expect((await fetch(`${server.url}/`)).status).toBe(200);
  });
});

test.describe('declared redirects', () => {
  let server: FixtureServer;

  test.beforeAll(async () => {
    server = await startDev(fixtureRoot('redirects'));
  });

  test.afterAll(async () => {
    await server.stop();
  });

  /* The very bytes the artifact would serve — parity over a live 302 — minus
     the canonical link, which needs the base only build knows. */
  test('a redirect from serves the meta-refresh stub', async () => {
    const res = await fetch(`${server.url}/old-place`);
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain('<meta http-equiv="refresh" content="0;url=/new-place">');
    expect(html).toContain('<a href="/new-place">');
  });
});

/* The page itself renders, and the island fails in the browser. React then takes it
   off the page, and says so only in the console. */
test('an island that needs build-only code shows why it is gone', async ({ page }) => {
  const server = await startDev(fixtureRoot('build-only-in-pack'));
  try {
    await page.goto(`${server.url}/`);
    await expect(page.locator('vite-error-overlay')).toContainText(
      'routeTo only works while the site is being built — use it in the page',
    );
  } finally {
    await server.stop();
  }
});

/* What internal/build-only-check.ts must leave alone, in the build and in dev. */
test('build-only code that no browser runs is no problem', async ({ page }) => {
  const root = await buildFixture('build-only-harmless');
  // what the site's pack imports is in no script, because that pack is for styles
  const assets = join(root, 'out', 'site', 'assets');
  for (const script of (await readdir(assets)).filter((name) => name.endsWith('.js'))) {
    expect(await readFile(join(assets, script), 'utf8')).not.toContain('We answer');
  }
  for (const start of [startPreview, startDev]) {
    const server = await start(root);
    try {
      await page.goto(`${server.url}/signup`, { waitUntil: 'networkidle' });
      const button = page.getByRole('button');
      await button.click();
      await expect(button).toHaveText('Sign up 1');
      await expect(page.getByRole('link')).toHaveAttribute('href', '/signup/help');
      await expect(page.locator('output')).toHaveText('from the worker');
      await expect(page.locator('body')).toHaveCSS('color', 'rgb(102, 51, 153)');
      await expect(page.locator('vite-error-overlay')).toHaveCount(0);
    } finally {
      await server.stop();
    }
  }
});

/** Two writes to one path inside about 50ms reach the watcher as one event
    (vite 8.4.6, measured in dev.test.ts); the rename below is two distinct
    paths but the same caution applies between edits. */
const settle = (): Promise<void> => new Promise((r) => setTimeout(r, 300));

test.describe('md link targets are watched', () => {
  let root: string;
  let server: FixtureServer;

  test.beforeAll(async () => {
    root = await workingCopy('linked');
    await buildSite(root);
    server = await startDev(root);
  });

  test.afterAll(async () => {
    await server.stop();
  });

  /* The claim is markdown-plugin's addWatchFile specifically: a linked file's
     rename must re-run the md TRANSFORM, whose refusal names the md file and
     the ref — not limp on to some downstream error off a stale compiled
     module. The sitemap import is fixed up in the same edit, so the transform
     is the only thing left to notice the rename. */
  test('renaming a linked page dir re-fails the md transform', async ({}, testInfo) => {
    testInfo.setTimeout(30_000);
    expect((await fetch(`${server.url}/one`)).status).toBe(200);

    await rename(join(root, 'src', 'two'), join(root, 'src', 'three'));
    await settle();
    const sitemapFile = join(root, 'src', 'sitemap.tsx');
    const sitemap = await readFile(sitemapFile, 'utf8');
    await writeFile(sitemapFile, sitemap.replaceAll('./two/index.tsx', './three/index.tsx'), 'utf8');

    await expect.poll(async () => (await fetch(`${server.url}/one`)).status).toBe(500);
    const overlay = await (await fetch(`${server.url}/one`)).text();
    expect(overlay).toContain('dangling md link ref');
    expect(overlay).toContain('src/one/prose.md');
  });
});
