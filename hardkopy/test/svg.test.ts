/* An SVG is an image like any other, wherever a site uses it: imported in TSX, in
   markdown, and in a script (doc/code/testing.md for the three families that
   this drives). contract.test.ts has the rest of what an image does. */
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { buildSite, workingCopy } from './fixture.ts';
import { startDev, startPreview } from './server.ts';

const bigUrl = /^\/assets\/image\/big-[0-9a-f]{8}\.svg$/;

let root: string;

// A copy, because an earlier run's sidecars are still in a fixture's own out/.
test.beforeAll(async () => {
  root = await workingCopy('svg');
  await buildSite(root);
});

/* Two images with the same name and contents have one address. They're one image,
   and not two that clash. */
test('an SVG is published once, byte for byte', async () => {
  const dir = join(root, 'out', 'site', 'assets', 'image');
  const names = await readdir(dir);
  expect(names.sort()).toEqual([
    expect.stringMatching(/^big-[0-9a-f]{8}\.svg$/),
    expect.stringMatching(/^dot-[0-9a-f]{8}\.svg$/),
  ]);
  const published = await readFile(join(dir, names[0]!));
  expect(published.equals(await readFile(join(root, 'src', 'big.svg')))).toBe(true);
});

test('prepare writes a sidecar for an SVG', async () => {
  const sidecar = await readFile(join(root, 'out', 'sidecar', 'big.d.svg.ts'), 'utf8');
  expect(sidecar).toContain('export default src;');
  expect(sidecar).toContain('export declare const url: string;');
});

/* decode() rejects when the browser can't show the image, such as when it was sent
   as the wrong type. */
for (const [verb, start] of Object.entries({ preview: startPreview, dev: startDev })) {
  test(`${verb} gives a browser every SVG on the page`, async ({ page }) => {
    const server = await start(root);
    try {
      await page.goto(`${server.url}/`);
      await expect(page.getByAltText('from public/')).toHaveCount(1);
      const shown = await page.evaluate(async () => {
        const images = [...document.querySelectorAll('img')];
        await Promise.all(images.map((image) => image.decode()));
        return images.map((image) => [image.alt, image.getAttribute('src')]);
      });
      expect(shown).toEqual([
        ['big', expect.stringMatching(bigUrl)],
        ['other big', shown[0]![1]],
        ['dot', expect.stringMatching(/^data:image\/svg\+xml;base64,/)],
        ['dot url', expect.stringMatching(/^\/assets\/image\/dot-[0-9a-f]{8}\.svg$/)],
        ['from markdown', shown[0]![1]],
        ['from a script', shown[0]![1]],
        ['from public/', '/in-public.svg'],
      ]);
    } finally {
      await server.stop();
    }
  });
}
