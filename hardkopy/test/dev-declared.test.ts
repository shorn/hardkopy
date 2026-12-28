/* Dev serves what the site declares beside its pages, as the artifact would —
   the notFound page for an unknown route (status 404, real page body), a
   redirect's stub for a retired URL, the feeds and sitemap.xml — refuses two
   things in one place as the build does, and re-checks an md link when its target
   file moves. All visible only from a running dev server (doc/code/testing.md).
   One that edits source drives a workingCopy, and the committed fixtures of the
   others are driven in place.

   One server at a time: the file's fixtures share the fixed dev port, so
   each describe owns its server's whole lifecycle. */
import { copyFile, cp, mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import {
  buildFixture,
  buildSite,
  editSitemap,
  fixtureRoot,
  workingCopy,
  type SiteFacts,
} from './fixture.ts';
import { startDev, type FixtureServer } from './server.ts';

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

test('a feed, sitemap.xml and robots.txt are the ones that the build writes', async () => {
  const canonicalBase = 'https://feed.example';
  const robots = 'User-agent: *\nDisallow:';
  const root = await buildFixture('feed', { canonicalBase, robots });
  const server = await startDev(root, canonicalBase, robots);
  try {
    for (const [file, type] of [
      ['feed/site.atom', 'application/atom+xml'],
      ['sitemap.xml', 'application/xml'],
      ['robots.txt', 'text/plain; charset=utf-8'],
    ] as const) {
      const res = await fetch(`${server.url}/${file}`);
      expect(res.status, file).toBe(200);
      expect(res.headers.get('content-type'), file).toBe(type);
      expect(await res.text(), file).toBe(await readFile(join(root, 'out', 'site', file), 'utf8'));
    }
  } finally {
    await server.stop();
  }
});

/* Dev and the build make their model of the site from the same options
   (internal/site.ts). Otherwise a site would look right in dev and then fail to
   build, or the other way around. Each of these is only right, or only wrong,
   because of an option that's there or isn't. */
test.describe('dev refuses a site if the build does, and for the same reason', () => {
  const canonicalBase = 'https://same.example';
  const linkTo = (path: string) => (root: string) =>
    editSitemap(root, '[two](/two "the second page")', `[two](${path})`);

  for (const [what, fixture, facts, change, refusal] of [
    [
      'its own sitemap.xml, without a canonicalBase', 'minimal', {},
      async (root) => {
        await mkdir(join(root, 'public'), { recursive: true });
        await writeFile(join(root, 'public', 'sitemap.xml'), '<urlset/>', 'utf8');
      },
      undefined,
    ],
    ['a link to robots.txt, with the robots option', 'linked', { canonicalBase, robots: 'User-agent: *' }, linkTo('/robots.txt'), undefined],
    ['a link to sitemap.xml, with a canonicalBase', 'linked', { canonicalBase }, linkTo('/sitemap.xml'), undefined],
    ['a link to sitemap.xml, without a canonicalBase', 'linked', {}, linkTo('/sitemap.xml'), undefined],
    [
      'a link to sitemap.xml, on a site with no siteUrls to have one at', 'public-file', {},
      (root) => editSitemap(root, 'href="/logo.svg"', 'href="/sitemap.xml"'),
      "/sitemap.xml isn't on the site or in externalUrls",
    ],
    ['a canonicalBase that is not in siteUrls', 'linked', { canonicalBase: 'https://other.example' }, undefined, "this build is for https://other.example, which isn't in siteUrls"],
    [
      "an image that isn't there", 'public-file', {},
      (root) => editSitemap(root, 'src={logo}', 'src="/logoo.svg"'),
      '/logoo.svg in the src of',
    ],
    [
      "the address of an imported image that isn't there", 'public-file', {},
      (root) => editSitemap(root, 'src={logo}', 'src="/assets/image/logo-0badcafe.svg"'),
      "/assets/image/logo-0badcafe.svg in the src of",
    ],
    ['an import that is not published', 'unpublished-import', {}, undefined, 'where public/photo.webp is /photo.webp'],
    ['a feed entry that links nowhere', 'feed-dangling-link', { canonicalBase: 'https://f.example' }, undefined, "link https://f.example/nowhere isn't on the site"],
    ['a link to an id on another page', 'linked', {}, linkTo('/two#details'), undefined],
    ['a feed, without a canonicalBase', 'feed', {}, undefined, 'feeds are declared but canonicalBase is not'],
    ['robots.txt with a mistake in it', 'linked', { canonicalBase, robots: 'Sitemap: /sitemap.xml' }, undefined, 'robots content carries a Sitemap: line'],
    ['an island that no bundle declares', 'uncovered-island-container', {}, undefined, "island container(s) that no bundle on this page declares: Ghost"],
    ['two things in one place', 'clash', {}, undefined, 'is the file help.html, and public/help.html is the file help.html'],
  ] as [string, string, SiteFacts, ((root: string) => Promise<void>) | undefined, string | undefined][]) {
    test(what, async () => {
      const root = await workingCopy(fixture);
      await change?.(root);
      const refusedBy = await buildSite(root, facts).then(() => undefined, (err: Error) => err.message);
      const server = await startDev(root, facts.canonicalBase, facts.robots);
      try {
        const res = await fetch(`${server.url}/`);
        const body = await res.text();
        if (refusal === undefined) {
          expect(refusedBy).toBe(undefined);
          expect(res.status, body).toBe(200);
        } else {
          expect(refusedBy).toContain(refusal);
          expect(res.status).toBe(500);
          expect(body).toContain(refusal);
        }
      } finally {
        await server.stop();
      }
    });
  }
});

/* The rest of what the build checks. Dev has one page and no compiled files, and
   taking what it doesn't have for a mistake would be worse than saying nothing. */
test("dev serves a page with a mistake that it can't see", async () => {
  const root = await workingCopy('linked');
  await editSitemap(root, '[two](/two "the second page")', '[two](/two#absent) [script](/assets/absent.js)');
  const build = buildSite(root);
  await expect(build).rejects.toThrow('/two has no id "absent"');
  await expect(build).rejects.toThrow("(/assets/absent.js) in an md template isn't on the site");
  const server = await startDev(root);
  try {
    expect((await fetch(`${server.url}/`)).status).toBe(200);
  } finally {
    await server.stop();
  }
});

/* Vite answers for public/ first, unless the site's vite.config.ts tells it not to
   or to use another folder. The build publishes public/ whatever that file says. */
test("dev has the files in public/ when Vite doesn't", async () => {
  const root = await workingCopy('minimal');
  await cp(join(fixtureRoot('public-file'), 'public'), join(root, 'public'), { recursive: true });
  await writeFile(join(root, 'vite.config.ts'), 'export default { publicDir: false };\n', 'utf8');
  const server = await startDev(root);
  try {
    for (const [url, file, type] of [
      ['/my%20logo.svg', 'my logo.svg', 'image/svg+xml'],
      ['/photo.png?v=2', 'photo.png', 'image/png'],
    ] as const) {
      const res = await fetch(`${server.url}${url}`);
      expect(res.status, url).toBe(200);
      expect(res.headers.get('content-type'), url).toBe(type);
      const served = Buffer.from(await res.arrayBuffer());
      expect(served.equals(await readFile(join(root, 'public', file))), url).toBe(true);
    }
  } finally {
    await server.stop();
  }
});

/* A page can be refused for what's in public/ or isn't, so a change there has to show
   up in the browser as one in src/ does. */
test('an error goes away once its cause in public/ is put right', async ({ page }) => {
  const root = await workingCopy('public-file');
  await editSitemap(root, 'src={logo}', 'src="/added.svg"');
  const server = await startDev(root);
  const overlay = page.locator('vite-error-overlay');
  try {
    await page.goto(server.url);
    await expect(overlay).toBeVisible();
    await copyFile(join(root, 'public', 'logo.svg'), join(root, 'public', 'added.svg'));
    await expect(page.locator('img').first()).toHaveAttribute('src', '/added.svg');

    await writeFile(join(root, 'public', 'old.css'), 'p { background: url(/absent.svg) }', 'utf8');
    await expect(overlay).toBeVisible();
    await settle();
    await writeFile(join(root, 'public', 'old.css'), 'p { background: url(/added.svg) }', 'utf8');
    await expect(page.locator('img').first()).toHaveAttribute('src', '/added.svg');
  } finally {
    await server.stop();
  }
});

/* Vite doesn't know that such a sitemap imports the page, or that the site has the
   image that the page imports. */
test('a sitemap can work out the name of a page that it imports', async () => {
  const root = await workingCopy('linked');
  const two = join(root, 'src', 'two');
  await copyFile(join(fixtureRoot('public-file'), 'public', 'photo.png'), join(two, 'photo.png'));
  await writeFile(
    join(two, 'index.tsx'),
    "import { url } from './photo.png';\n" +
      'export const src = import.meta;\n' +
      'export default () => <img id="details" src={url} alt="" />;\n',
    'utf8',
  );
  await editSitemap(
    root,
    "import twoBody, { src as twoSrc } from './two/index.tsx';",
    "const name = 'two';\n" +
      'const { default: twoBody, src: twoSrc } = await import(new URL(`./${name}/index.tsx`, import.meta.url).href);',
  );
  await buildSite(root);
  const server = await startDev(root);
  try {
    const res = await fetch(`${server.url}/two`);
    expect(res.status, await res.text()).toBe(200);
  } finally {
    await server.stop();
  }
});

/** Two writes to one path inside about 50ms reach the watcher as one event
    (vite 8.0.16, measured in dev.test.ts); the rename below is two distinct
    paths but the same caution applies between edits. */
const settle = (): Promise<void> => new Promise((r) => setTimeout(r, 300));

/* Whether the file is there is asked each time that the page renders, so nothing has to
   be forgotten when it comes or goes. */
test('a markdown link to a file is refused while the file is gone', async ({ page }) => {
  const root = await workingCopy('linked');
  const [two, three] = [join(root, 'src', 'two'), join(root, 'src', 'three')];
  const server = await startDev(root);
  try {
    await page.goto(`${server.url}/one`);
    await expect(page.locator('h1')).toHaveText('one');

    await rename(two, three);
    await settle();
    await editSitemap(root, './two/index.tsx', './three/index.tsx');
    await expect(page.locator('vite-error-overlay')).toContainText(
      "/one: md link (../two/index.tsx) in src/one/prose.md: there's no file at src/two/index.tsx",
    );

    await rename(three, two);
    await settle();
    await editSitemap(root, './three/index.tsx', './two/index.tsx');
    await expect(page.locator('h1')).toHaveText('one');
  } finally {
    await server.stop();
  }
});
