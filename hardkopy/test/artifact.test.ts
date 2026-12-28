/* The output is a working website once it is served: `build`, served through
   `preview`, driven by a real browser. The claims are
   design/website-lifecycle.md's, and none of them is observable anywhere
   else (doc/code/testing.md).

   Nothing here fakes network. page.route() would, so the suite does not use
   it; observation is page.on('request'), which is what these claims need
   anyway. */
import { expect, test, type Page, type Request } from '@playwright/test';
import { buildFixture } from './fixture.ts';
import { startPreview, type FixtureServer } from './server.ts';

let server: FixtureServer;

test.beforeAll(async () => {
  server = await startPreview(await buildFixture('island'));
});

test.afterAll(async () => {
  await server.stop();
});

/** Every way a page can come back wrong on a static host: a request the
    browser could not complete, and one the host answered with an error. The
    build makes a dangling css url() fatal; this covers everything it does not
    see — images, fonts, anything out of public/. */
function watchForFailures(page: Page): string[] {
  const failures: string[] = [];
  page.on('requestfailed', (req: Request) => {
    failures.push(`${req.url()} — ${req.failure()?.errorText ?? 'failed'}`);
  });
  page.on('response', (res) => {
    if (res.status() >= 400) failures.push(`${res.url()} — HTTP ${res.status()}`);
  });
  return failures;
}

/* The central promise. Inspecting the HTML cannot prove it: only watching what
   the browser fetches can. Both halves run against one watcher, so the empty
   result on / is read against a page that does fetch. */
test('a page fetches script only if it has an island', async ({ page }) => {
  const scripts: string[] = [];
  page.on('request', (req) => {
    if (req.resourceType() === 'script') scripts.push(req.url());
  });

  await page.goto(`${server.url}/`);
  await expect(page.getByRole('heading', { name: 'Plain page' })).toBeVisible();
  expect(scripts).toEqual([]);

  await page.goto(`${server.url}/widget`);
  await expect(page.getByRole('heading', { name: 'Widget page' })).toBeVisible();
  expect(scripts.length).toBeGreaterThan(0);
});

test('every page loads with zero failed requests', async ({ page }) => {
  const failures = watchForFailures(page);

  for (const route of ['/', '/widget']) {
    await page.goto(`${server.url}${route}`);
    await expect(page.locator('h1')).toBeVisible();
  }

  expect(failures).toEqual([]);
});

/* "Every page is complete as plain HTML: readers, crawlers and agents get the
   whole page" — including the island's own prerendered markup, which is in the
   document before any script runs. */
test('content is present with JavaScript disabled', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  try {
    await page.goto(`${server.url}/widget`);
    await expect(page.getByRole('heading', { name: 'Widget page' })).toBeVisible();
    await expect(page.getByRole('button')).toHaveText('count: 41');
  } finally {
    await context.close();
  }
});

/* The rendered count comes from the build, so only the changed count shows that React has
   taken the island over. */
test('an island renders, starts and responds', async ({ page }) => {
  // Its script is only asked for once the page's own has run.
  await page.goto(`${server.url}/widget`, { waitUntil: 'networkidle' });

  const counter = page.locator('[data-island="hydrateCounter"]');
  await expect(counter).toBeVisible();
  await expect(counter.getByRole('button')).toHaveText('count: 41');

  await counter.getByRole('button').click();
  await expect(counter.getByRole('button')).toHaveText('count: 42');
});

/* The suite's one content-type assertion, on the newest MIME row: an emitted
   gif must arrive declared as one, or a browser is free to guess. Fetched with
   the request client, not a decoded <img>, so the header itself is what
   passes. */
test('an emitted gif serves with its content-type', async ({ page }) => {
  await page.goto(`${server.url}/`);
  const src = await page.locator('#anim').getAttribute('src');
  expect(src).toMatch(/^\/assets\/image\/anim-[0-9a-f]{8}\.gif$/);

  const res = await page.request.get(`${server.url}${src!}`);
  expect(res.status()).toBe(200);
  expect(res.headers()['content-type']).toBe('image/gif');
});

/* A page's URL carries no extension, and every link in the fixture is written
   that way because that is how a site links to its own pages. The rest of the
   URL-to-file mapping is urls.test.ts. */
test('an extensionless url resolves to its page', async ({ page }) => {
  const response = await page.goto(`${server.url}/widget`);

  expect(response?.status()).toBe(200);
  await expect(page.getByRole('heading', { name: 'Widget page' })).toBeVisible();
});
