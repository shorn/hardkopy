/* Dev renders what build renders, and recovers from failure — visible only
   from a running dev server (doc/code/testing.md).

   Dev failures are silent where build failures are loud: a broken build stops
   you, a broken dev server keeps serving while lying. That is what these cover.

   Editing source is the method here, not a side effect, so the site under test
   is a throwaway copy (fixture.ts's workingCopy) rather than the committed
   fixture. */
import { get } from 'node:http';
import { access, copyFile, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { buildSite, workingCopy } from './fixture.ts';
import { startDev, type FixtureServer } from './server.ts';

let root: string;
let server: FixtureServer;
let island: string;
let islandSource: string;

test.beforeAll(async () => {
  root = await workingCopy('island');
  await buildSite(root);
  island = join(root, 'src', 'widget', 'island', 'Counter.tsx');
  islandSource = await readFile(island, 'utf8');
  server = await startDev(root);
});

test.afterAll(async () => {
  await server.stop();
});

/** The three differences dev is supposed to have, and nothing else.
    Order matters: vite's own injections go first, or the substitution below
    would claim them. */
const normalise = (html: string): string =>
  html
    // transformIndexHtml injects @vitejs/plugin-react's refresh preamble as an
    // inline module script, and vite's HMR client as a src one
    .replace(/<script type="module">[\s\S]*?<\/script>/g, '')
    .replace(/<script type="module" src="\/@[^"]*"><\/script>/g, '')
    // a pack resolves to its hashed bundle path in the artifact, and to the
    // source module vite serves in dev
    .replace(/(<script type="module" src=")[^"]*(">)/g, '$1PACK$2')
    // dev pages carry no stylesheet <link>: a pack's styles arrive through its
    // module, which is also why a dev page flashes unstyled
    .replace(/<link rel="stylesheet"[^>]*>/g, '')
    // the injection above leaves the head indented differently
    .replace(/>\s+</g, '><');

/* The centre of the family. internal/dev-server.ts claims it "runs the same
   prerender the static build runs" and internal/host.ts claims a page "renders
   identically in both"; two headers assert it, and this is what enforces it.

   Both sides are computed in the same run from the same source, so neither
   ratifies the other — unlike a frozen copy of the output, which could only
   ever prove it is unchanged (doc/code/testing.md). */
test('dev renders what build renders', async () => {
  const built = await readFile(join(root, 'out', 'site', 'widget.html'), 'utf8');
  const served = await (await fetch(`${server.url}/widget`)).text();

  expect(normalise(served)).toBe(normalise(built));
});

/* Only an unknown route 404s — answered with the dev diagnostic (nearest
   match, declared-route listing), because this fixture declares no notFound
   page (dev-declared.test.ts covers the declared one). Anything the
   prerender throws is a real error and gets the overlay instead, which is
   the next test's 500. */
/* It does that by asking to upgrade, as hot reload does too. Java's own client
   offers it by default. */
test('dev answers a client that offers HTTP/2', async () => {
  const status = await new Promise((done, fail) => {
    get(`${server.url}/`, { headers: { connection: 'Upgrade', upgrade: 'h2c' } }, (res) => {
      res.resume();
      done(res.statusCode);
    }).on('error', fail);
  });
  expect(status).toBe(200);
});

test('an unknown route is the only 404, answered with the route diagnostic', async () => {
  expect((await fetch(`${server.url}/widget`)).status).toBe(200);
  const res = await fetch(`${server.url}/widgets`);
  expect(res.status).toBe(404);
  const body = await res.text();
  expect(body).toContain('/widgets is not a declared route — did you mean /widget?');
  expect(body).toContain('<a href="/">/</a>');
  expect(body).toContain('<a href="/widget">/widget</a>');
});

/* The parity property extended to images, and the only place the dev serving
   branch is visible: the URL in the built page is fetched from the DEV server
   and must answer with the source bytes — same URL, same bytes, no
   normalisation. */
test('an imported image serves at the URL the build emits', async () => {
  const built = await readFile(join(root, 'out', 'site', 'index.html'), 'utf8');
  const url = /\/assets\/image\/photo-[0-9a-f]{8}\.png/.exec(built)?.[0];
  expect(url).toBeDefined();

  const res = await fetch(`${server.url}${url!}`);
  expect(res.status).toBe(200);
  expect(res.headers.get('content-type')).toBe('image/png');
  const served = Buffer.from(await res.arrayBuffer());
  const source = await readFile(join(root, 'src', 'photo.png'));
  expect(served.equals(source)).toBe(true);
});

/* The sidecar table drives the watcher: an image appearing gets its types, a
   deleted one loses them — the editor's view stays honest mid-session. */
test('an image appearing and disappearing regenerates sidecars', async () => {
  const exists = (p: string): Promise<boolean> => access(p).then(() => true, () => false);
  const image = join(root, 'src', 'appeared.png');
  const sidecar = join(root, 'out', 'sidecar', 'appeared.d.png.ts');

  await copyFile(join(root, 'src', 'photo.png'), image);
  await expect.poll(() => exists(sidecar)).toBe(true);

  await rm(image);
  await expect.poll(() => exists(sidecar)).toBe(false);
});

/** Two writes to one path inside about 50ms reach the dev server's watcher as
    a single event (vite 8.4.6, measured), so an edit made that soon after
    another is simply never seen. An author's break-then-fix cycle is seconds;
    this is that gap, made explicit rather than left to chance. */
const settle = (): Promise<void> => new Promise((r) => setTimeout(r, 300));

/* The file that gets fixed here is the one that was broken, and Vite invalidates
   that one by itself (vite 8.4.6). An error that goes away when a missing file
   appears needs the reset in internal/dev-server.ts, and dev-reload.test.ts has
   the test for it. */
test('a render failure shows the overlay and clears on the fix', async () => {
  const url = `${server.url}/widget`;
  try {
    await writeFile(island, `${islandSource}\nthis is not typescript(\n`, 'utf8');

    await expect.poll(async () => (await fetch(url)).status).toBe(500);
    const overlay = await (await fetch(url)).text();
    expect(overlay).toContain('ErrorOverlay');
    expect(overlay).toContain('Counter.tsx');
  } finally {
    await settle();
    await writeFile(island, islandSource, 'utf8');
  }

  await expect.poll(async () => (await fetch(url)).status).toBe(200);
  expect(await (await fetch(url)).text()).toContain('Widget page');
});

/** A value a full page reload would wipe, kept where only this page can see
    it. `window` carries no such field, hence the cast. */
interface Witness {
  survivedTheEdit?: boolean;
}

/* The one browser-driven dev test, and the flakiest thing in the suite — last
   for that reason. Two independent witnesses that no navigation happened: the
   flag above, and the island's own count, which only a hot swap preserves. */
test('an island edit hot-reloads in place, without a navigation', async ({ page }) => {
  await page.goto(`${server.url}/widget`);

  const button = page.locator('[data-island="Counter"] button');
  await expect(button).toHaveText('count: 41');
  await button.click();
  await expect(button).toHaveText('count: 42');
  await page.evaluate(() => {
    (window as unknown as Witness).survivedTheEdit = true;
  });

  await writeFile(island, islandSource.replace('count: ', 'hits: '), 'utf8');

  await expect(button).toHaveText('hits: 42');
  const witness = await page.evaluate(() => (window as unknown as Witness).survivedTheEdit);
  expect(witness).toBe(true);
});
