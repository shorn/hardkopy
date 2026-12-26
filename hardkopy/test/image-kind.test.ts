/* Every kind of picture reaches the reader: the build publishes it, and preview
   and dev send it as the type that its extension names. Contract, artifact and
   dev families in one file (doc/code/testing.md), because each claim is made of
   every kind, and the image-kind fixture has a picture of each. */
import { access, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { buildFixture } from './fixture.ts';
import { startDev, startPreview, type FixtureServer } from './server.ts';

const typeByFile = {
  '50% off #1.webp': 'image/webp',
  'camera.JPG': 'image/jpeg',
  'my drawing.svg': 'image/svg+xml',
  'photo.avif': 'image/avif',
  'photo.jpeg': 'image/jpeg',
  'photo.webp': 'image/webp',
};

let root: string;
let html: string;
let preview: FixtureServer;
let dev: FixtureServer;

test.beforeAll(async () => {
  root = await buildFixture('image-kind');
  html = await readFile(join(root, 'out', 'site', 'index.html'), 'utf8');
  preview = await startPreview(root);
  dev = await startDev(root);
  // dev only knows the pictures once it has rendered a page
  await fetch(`${dev.url}/`);
});

test.afterAll(async () => {
  await preview.stop();
  await dev.stop();
});

const publishedUrl = (file: string): string | undefined =>
  new RegExp(`<img id="${file}" src="([^"]+)"`).exec(html)?.[1];

test('a picture is published byte for byte, and sent as its own type', async () => {
  for (const [file, type] of Object.entries(typeByFile)) {
    const url = publishedUrl(file);
    expect(url, file).toMatch(/^\/assets\/image\/[\w -]+-[0-9a-f]{8}\.[A-Za-z]+$/);
    const source = await readFile(join(root, 'src', file));
    for (const server of [preview, dev]) {
      const res = await fetch(`${server.url}${url!}`);
      expect(res.status, `${server.url}${url!}`).toBe(200);
      expect(res.headers.get('content-type'), `${server.url}${url!}`).toBe(type);
      expect(Buffer.from(await res.arrayBuffer()).equals(source), file).toBe(true);
    }
  }
});

/* The type half: without it, tsc reports the import as a missing module. */
test('prepare writes a sidecar for every kind, in the case of the file', async () => {
  for (const name of ['camera.d.JPG.ts', 'my drawing.d.svg.ts', 'photo.d.avif.ts', 'photo.d.jpeg.ts', 'photo.d.webp.ts']) {
    await access(join(root, 'out', 'sidecar', name));
  }
});

/* naturalWidth is 0 for a picture that the browser couldn't read, whether it
   came from a file or is written into the page. */
test('a browser shows every kind, from TSX and from markdown', async ({ page }) => {
  await page.goto(`${preview.url}/`);
  await page.waitForLoadState('load');
  const widths = await page.locator('img').evaluateAll((images) =>
    images.map((image) => [(image as HTMLImageElement).alt || image.id, (image as HTMLImageElement).naturalWidth]),
  );
  expect(widths).toHaveLength(15);
  expect(widths.filter(([, width]) => width === 0)).toEqual([]);
});

test('an import of a file in public/ gives its address there', async () => {
  expect(html).toContain('<img id="badge" src="/badge.png"');
});
