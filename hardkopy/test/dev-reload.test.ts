/* dev refreshes an open page after an edit, and goes on doing it whatever else
   happens around it. Dev family (doc/code/testing.md). When this breaks, nothing
   says so: the page stays as it was, and the author looks for the mistake in the
   edit.

   Every test edits source, so each one drives a workingCopy. */
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { fixtureRoot, workingCopy } from './fixture.ts';
import { startDev, type FixtureServer } from './server.ts';

async function edit(file: string, from: string, to: string): Promise<void> {
  const source = await readFile(file, 'utf8');
  await writeFile(file, source.replace(from, to), 'utf8');
}

/** Edits the page at /two of a copy of the linked site, which is open in the
    browser, and waits for the browser to show it. */
async function expectEditToShow(page: Page, root: string): Promise<void> {
  await edit(join(root, 'src', 'two', 'index.tsx'), '>two<', '>two, edited<');
  await expect(page.locator('h1')).toHaveText('two, edited');
}

test('an edit shows after vite.config.ts has changed', async ({ page }) => {
  const root = await workingCopy('linked');
  const dev = await startDev(root);
  try {
    await page.goto(`${dev.url}/two`);
    await page.evaluate(() => document.body.setAttribute('data-old', ''));
    await edit(join(root, 'vite.config.ts'), 'export default', '// changed\nexport default');
    // Vite makes a new server, and the page reloads itself once that one answers
    await expect(page.locator('body[data-old]')).toHaveCount(0);
    await expectEditToShow(page, root);
  } finally {
    await dev.stop();
  }
});

test('an edit shows while another dev server is running', async ({ page }) => {
  const root = await workingCopy('linked');
  const other = await startDev(fixtureRoot('minimal'));
  let dev: FixtureServer | undefined;
  try {
    dev = await startDev(root, undefined, 5174);
    await page.goto(`${dev.url}/two`);
    await expectEditToShow(page, root);
  } finally {
    await dev?.stop();
    await other.stop();
  }
});

/* A port of its own was once the way to run two dev servers. */
test('hot reload shares the port of dev, whatever vite.config.ts says', async ({ page }) => {
  const root = await workingCopy('linked');
  await edit(
    join(root, 'vite.config.ts'),
    'defineConfig({',
    'defineConfig({\n  server: { hmr: { port: 24679, overlay: false } },',
  );
  const dev = await startDev(root);
  try {
    const socket = page.waitForEvent('websocket');
    await page.goto(`${dev.url}/two`);
    expect(new URL((await socket).url()).port).toBe(new URL(dev.url).port);
    await expectEditToShow(page, root);
  } finally {
    await dev.stop();
  }
});

/* An author names a picture first, and fills the asset store after. The file
   appears outside src/. */
test('a picture that was missing shows once its file is there', async ({ page }) => {
  const root = await workingCopy('dangling-md-image');
  await writeFile(join(root, 'src', 'prose.md'), '![late](/asset-root/photo/late.png)\n', 'utf8');
  await mkdir(join(root, 'out', 'asset-root', 'photo'), { recursive: true });
  const dev = await startDev(root);
  try {
    await page.goto(`${dev.url}/`);
    await expect(page.locator('vite-error-overlay')).toContainText(
      'dangling image ref: /asset-root/photo/late.png from src/prose.md — tried out/asset-root/photo/late.png',
    );
    await copyFile(
      join(fixtureRoot('image'), 'src', 'dot.png'),
      join(root, 'out', 'asset-root', 'photo', 'late.png'),
    );
    await expect(page.getByAltText('late')).toBeVisible();
  } finally {
    await dev.stop();
  }
});
