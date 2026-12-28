/* preview compresses by the policy it is given, here the CloudFront preset.
   Artifact family (doc/code/testing.md): the same server over the same built
   fixture, driven without a browser because the observation is the response
   header and the byte count on the wire — a browser decodes both away.

   The policy is asked for by name rather than inherited. The rest of the suite
   runs uncompressed, for the reason on startPreview in test/server.ts. */
import { readdir, stat } from 'node:fs/promises';
import http from 'node:http';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { cloudfrontCompression } from '#hardkopy/tooling/preview.ts';
import { buildFixture } from './fixture.ts';
import { startPreview, type FixtureServer } from './server.ts';

let server: FixtureServer;
let siteDir: string;

test.beforeAll(async () => {
  const root = await buildFixture('island');
  siteDir = join(root, 'out', 'site');
  server = await startPreview(root, 'cloudfront');
});

test.afterAll(async () => {
  await server.stop();
});

interface Wire {
  encoding: string | undefined;
  vary: string | undefined;
  bytes: number;
}

/** node's http client rather than fetch: it sends no Accept-Encoding of its
    own and never decodes a body, so what arrives is what the host actually
    sent. */
function get(path: string, acceptEncoding?: string): Promise<Wire> {
  const headers: Record<string, string> =
    acceptEncoding === undefined ? {} : { 'accept-encoding': acceptEncoding };
  return new Promise((settle, fail) => {
    const req = http.request(`${server.url}${path}`, { headers }, (res) => {
      let bytes = 0;
      res.on('data', (chunk: Buffer) => {
        bytes += chunk.length;
      });
      res.on('end', () => {
        settle({ encoding: res.headers['content-encoding'], vary: res.headers['vary'], bytes });
      });
    });
    req.on('error', fail);
    req.end();
  });
}

/** The fixture's compiled script — its one file above the threshold — with the
    size it occupies on disk. Found by extension because the name is hashed. */
async function script(): Promise<{ path: string; size: number }> {
  const assets = join(siteDir, 'assets');
  const name = (await readdir(assets)).find((file) => file.endsWith('.js'));
  if (name === undefined) throw new Error(`no compiled script in ${assets}`);
  return { path: `/assets/${name}`, size: (await stat(join(assets, name))).size };
}

const widgetSize = (): Promise<number> =>
  stat(join(siteDir, 'widget.html')).then((s) => s.size);

/* Neither half below means anything unless the fixture straddles the threshold
   (doc/code/testability-guide.md). Asserted here so an edit that moves a file
   across it fails naming that, rather than as an encoding mismatch three tests
   down. */
test('the fixture straddles the policy threshold', async () => {
  expect((await script()).size).toBeGreaterThan(cloudfrontCompression.minBytes);
  expect(await widgetSize()).toBeLessThan(cloudfrontCompression.minBytes);
});

test('a body over the threshold comes back compressed', async () => {
  const { path, size } = await script();

  const res = await get(path, 'gzip, deflate, br');

  expect(res.encoding).toBe('br');
  expect(res.bytes).toBeLessThan(size);
});

test('a body under the threshold is sent unchanged', async () => {
  const res = await get('/widget', 'gzip, deflate, br');

  expect(res.encoding).toBeUndefined();
  expect(res.bytes).toBe(await widgetSize());
});

test('gzip is served where brotli is not offered', async () => {
  const { path } = await script();

  expect((await get(path, 'gzip')).encoding).toBe('gzip');
});

test('a request offering no encoding is answered unchanged', async () => {
  const { path, size } = await script();

  const res = await get(path);

  expect(res.encoding).toBeUndefined();
  expect(res.bytes).toBe(size);
  /* Set even where nothing was compressed: a cache keyed without it would hand
     this body to the client that did ask. */
  expect(res.vary).toBe('accept-encoding');
});
