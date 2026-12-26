/* A URL the site has is answered, and a file name is not a URL: how a URL maps
   to a file in the output, seen from the two servers that answer URLs locally
   — preview over the built files, dev over the route table. Artifact and dev
   families (doc/code/testing.md), driven with fetch because every claim here
   is a status and a body.

   Nothing is edited, so the committed fixture is driven in place. The two
   servers hold different ports, so one file runs both at once. */
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { buildFixture } from './fixture.ts';
import { startDev, startPreview, type FixtureServer } from './server.ts';

let root: string;
let preview: FixtureServer;
let dev: FixtureServer;

test.beforeAll(async () => {
  root = await buildFixture('urls');
  preview = await startPreview(root);
  dev = await startDev(root);
});

test.afterAll(async () => {
  await preview.stop();
  await dev.stop();
});

/* The dot is the case that needs saying: /version-1.26 is a page, and its
   name ends in what a file server would take for an extension. /guide is the
   other: a page with a page beneath it, so a file and a folder share its
   name. */
test('a page answers at its URL, a dot in it included', async () => {
  for (const server of [preview, dev]) {
    for (const path of ['/', '/guide', '/guide/part', '/version-1.26']) {
      const url = `${server.url}${path}`;
      expect((await fetch(url)).status, url).toBe(200);
    }
  }
  const page = await (await fetch(`${preview.url}/version-1.26`)).text();
  expect(page).toContain('urls version 1.26');
});

test("a page's file name is not a URL", async () => {
  for (const server of [preview, dev]) {
    for (const path of ['/index.html', '/guide.html', '/guide/part.html', '/version-1.26.html']) {
      const url = `${server.url}${path}`;
      expect((await fetch(url)).status, url).toBe(404);
    }
  }
});

/* /index and /404 are the two names a file-to-URL rule would otherwise
   invent: index.html is the page at /, and 404.html is no page at all. A
   trailing slash names nothing either. */
test('a URL the site does not have returns the notFound page at 404', async () => {
  for (const server of [preview, dev]) {
    for (const path of ['/no-such-page', '/index', '/404', '/guide/']) {
      const url = `${server.url}${path}`;
      const res = await fetch(url);
      expect(res.status, url).toBe(404);
      expect(res.headers.get('content-type'), url).toBe('text/html; charset=utf-8');
      expect(await res.text(), url).toContain('urls not found');
    }
  }
});

/* What a search engine asks a site's owner to publish, to prove that the site is
   theirs. It isn't a page, so its URL is its whole name, and only that. */
test('a .html file from public/ answers at its own name', async () => {
  for (const server of [preview, dev]) {
    const res = await fetch(`${server.url}/verify.html`);
    expect(res.status, server.url).toBe(200);
    expect(await res.text(), server.url).toBe('site-verification: verify.html\n');
    expect((await fetch(`${server.url}/verify`)).status, server.url).toBe(404);
  }
});

test('a URL with a broken escape is one that the site does not have', async () => {
  for (const server of [preview, dev]) {
    const url = `${server.url}/%E0%A4%A`;
    expect((await fetch(url)).status, url).toBe(404);
    // and the server is still there
    expect((await fetch(`${server.url}/`)).status, server.url).toBe(200);
  }
});

test('preview serves nothing from outside the built site', async () => {
  await mkdir(join(root, 'out', 'site-old'), { recursive: true });
  await writeFile(join(root, 'out', 'site-old', 'x.txt'), 'old', 'utf8');
  for (const path of ['/..%2fsite-old%2fx.txt', '/..%2f..%2fsrc%2fsitemap.tsx']) {
    expect((await fetch(`${preview.url}${path}`)).status, path).toBe(404);
  }
});
