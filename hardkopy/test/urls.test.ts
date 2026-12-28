/* A URL the site has is answered, and one it doesn't have is a 404, from the two
   servers that answer URLs locally — preview over the built files, dev over the model
   of the site. Preview is Vite's own server and only knows the files, so it also has a
   page at its file's name, and answers a miss with nothing. Artifact and dev families (doc/code/testing.md), driven with fetch because every claim here
   is a status and a body.

   Nothing is edited, so the committed fixture is driven in place. The two
   servers hold different ports, so one file runs both at once. */
import { expect, test } from '@playwright/test';
import { buildFixture } from './fixture.ts';
import { startDev, startPreview, type FixtureServer } from './server.ts';

let preview: FixtureServer;
let dev: FixtureServer;

test.beforeAll(async () => {
  const root = await buildFixture('urls');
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

test("a page's file name is not a URL in dev", async () => {
  for (const path of ['/index.html', '/guide.html', '/guide/part.html', '/version-1.26.html']) {
    expect((await fetch(`${dev.url}${path}`)).status, path).toBe(404);
  }
});

/* Somebody else may have asked for the name of a file in public/, such as Google to
   prove who owns the site, so a .html one isn't treated as a page. */
test('a .html file from public/ is at its own name, and in dev at no other', async () => {
  for (const server of [preview, dev]) {
    const res = await fetch(`${server.url}/google123.html`);
    expect(res.status, server.url).toBe(200);
    expect(await res.text(), server.url).toContain('google-site-verification');
  }
  expect((await fetch(`${dev.url}/google123`)).status).toBe(404);
});

/* The browser asks for exactly this if a link has a % that isn't escaped, and the
   build refuses such a link. */
test('a URL with a broken escape is a 404', async () => {
  for (const server of [preview, dev]) {
    expect((await fetch(`${server.url}/50%off`)).status, server.url).toBe(404);
  }
  expect(await (await fetch(`${dev.url}/50%off`)).text()).toContain('urls not found');
});

test('a URL the site does not have is a 404', async () => {
  for (const server of [preview, dev]) {
    for (const path of ['/no-such-page', '/guide/']) {
      const url = `${server.url}${path}`;
      expect((await fetch(url)).status, url).toBe(404);
    }
  }
});

/* /index and /404 are the two names a file-to-URL rule would otherwise
   invent: index.html is the page at /, and 404.html is no page at all. A
   trailing slash names nothing either. */
test('dev returns the notFound page at 404 for a URL the site does not have', async () => {
  for (const path of ['/no-such-page', '/index', '/404', '/guide/']) {
    const res = await fetch(`${dev.url}${path}`);
    expect(res.status, path).toBe(404);
    expect(res.headers.get('content-type'), path).toBe('text/html; charset=utf-8');
    expect(await res.text(), path).toContain('urls not found');
  }
});
