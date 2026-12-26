/* A site in a folder of its domain works at that address, and nowhere else. The
   folder is the site's prefix (internal/address.ts):
   - the build puts it on every URL that it writes, and refuses a typed URL that
     lacks it
   - preview and dev answer the site under it, as the site's host does, and
     answer nothing outside it

   Contract, artifact and dev families in one file (doc/code/testing.md),
   because all three make their claims about one site: prefixed, which has one
   of every URL that a prefix matters to. */
import { access, readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { buildFixture, fixtureRoot, workingCopy } from './fixture.ts';
import { startDev, startPreview, type FixtureServer } from './server.ts';

const canonicalBase = 'https://site.example/docs';

/** What a browser asks the server for, for every page the site has. */
const pagePaths = ['/docs/', '/docs/help', '/docs/help/mail', '/docs/widget'];

test.describe('the build', () => {
  let site: string;

  test.beforeAll(async () => {
    const root = await buildFixture('prefixed', { canonicalBase, robots: 'User-agent: *\nDisallow:' });
    site = join(root, 'out', 'site');
  });

  const emitted = (file: string): Promise<string> => readFile(join(site, file), 'utf8');

  /* Read off everything emitted, and not off the URLs that this test thinks of,
     so a URL that Hardkopy starts to write later is covered too. */
  test('every rooted URL in a page or a stylesheet has the prefix', async () => {
    const files = (await readdir(site, { recursive: true })).filter((f) => /\.(html|css)$/.test(f));
    const urls: string[] = [];
    for (const file of files) {
      for (const m of (await emitted(file)).matchAll(/(?:\s(?:href|src)="|url[(=]["']?)(\/[^"')]*)/g)) {
        urls.push(m[1]!);
      }
    }
    expect(urls.filter((url) => !url.startsWith('/docs/'))).toEqual([]);
    // each of the ways that a URL gets onto a page, or the line above proves less
    expect(urls).toContain('/docs/');
    expect(urls).toContain('/docs/icon.svg');
    for (const shape of [
      /^\/docs\/assets\/pack-[^/]+\.js$/,
      /^\/docs\/assets\/pack-[^/]+\.css$/,
      /^\/docs\/assets\/paper-[^/]+\.gif$/,
      /^\/docs\/assets\/image\/photo-[0-9a-f]{8}\.png$/,
    ]) {
      expect(urls.filter((url) => shape.test(url)), String(shape)).not.toEqual([]);
    }
  });

  test('a link the build works out has the prefix, and a typed one stays as typed', async () => {
    const help = await emitted('help.html');
    expect(help).toContain('<a href="/docs/">Home</a>'); // routeTo
    expect(help).toContain('<a href="/docs/widget">relative link</a>');
    expect(help).toContain('<a href="/docs/help/mail">typed link</a>');
    expect(help).toContain('<a href="/docs/help/mail#setup">typed link to an id</a>');
  });

  /* The host serves out/site/ as the folder, so a docs/ in it would be the
     prefix twice. */
  test('the prefix is not part of any file name', async () => {
    for (const file of ['index.html', 'help.html', 'help/mail.html', 'old-help.html', 'icon.svg']) {
      await access(join(site, file));
    }
    expect(await readdir(site)).not.toContain('docs');
  });

  test('sitemap.xml, robots.txt and a feed give full addresses with the prefix', async () => {
    const locs = [...(await emitted('sitemap.xml')).matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1]);
    expect(locs).toEqual(pagePaths.map((path) => `https://site.example${path}`));
    expect(await emitted('robots.txt')).toContain('\nSitemap: https://site.example/docs/sitemap.xml\n');
    const feed = await emitted('feed.atom');
    expect(feed).toContain('<link rel="self" href="https://site.example/docs/feed.atom"/>');
    expect(feed).toContain('<link rel="alternate" href="https://site.example/docs/"/>');
    expect(feed).toContain('<id>https://site.example/docs/help</id>');
  });

  /* The meta tag is what a browser follows, and nothing in the build checks it. */
  test('a redirect declared without the prefix sends the browser to the prefix', async () => {
    const stub = await emitted('old-help.html');
    expect(stub).toContain('<meta http-equiv="refresh" content="0;url=/docs/help">');
    expect(stub).toContain('<link rel="canonical" href="https://site.example/docs/help">');
    expect(stub).toContain('<a href="/docs/help">/docs/help</a>');
  });

  /* An author can write the address either way. Kept as part of the prefix, the
     slash would be in every URL twice. */
  test('a slash at the end of the address changes nothing', async () => {
    const before = [await emitted('help.html'), await emitted('sitemap.xml')];
    await buildFixture('prefixed', { canonicalBase: `${canonicalBase}/` });
    expect([await emitted('help.html'), await emitted('sitemap.xml')]).toEqual(before);
  });
});

/* Each of these sites is right for the root of a domain, so with a prefix its
   typed URLs are the only thing wrong with it. */
test.describe('a typed URL without the prefix fails the build', () => {
  test('in a TSX link', async () => {
    await expect(buildFixture('redirects', { canonicalBase })).rejects.toThrow(
      /\[compose] broken page references:\n {2}\/: link \/new-place is outside the site, which is at \/docs\/ — write \/docs\/new-place, or a full address if it belongs to another site/,
    );
  });

  test('in a markdown link', async () => {
    await expect(buildFixture('linked', { canonicalBase })).rejects.toThrow(
      /\[prerender] md link \(\/two\) in an md template: \/two is outside the site, which is at \/docs\/ — write \/docs\/two,/,
    );
  });

  test('in any other place on a page that a browser takes a URL from', async () => {
    const refusal = await buildFixture('unprefixed-urls', { canonicalBase }).then(
      () => 'nothing was refused',
      (err: Error) => err.message,
    );
    for (const [url, place] of [
      ['/icon.svg', 'href of <link>'],
      ['/photo.png', 'src of <img>'],
      ['/photo-large.png', 'srcSet of <img>'],
      ['/poster.png', 'poster of <video>'],
      ['/paper.png', 'style of <div>'],
      ['/preload.png', 'imageSrcSet of <link>'],
      ['/share.png', 'content of <meta>'],
      ['/next', 'content of <meta>'],
      ['/send', 'action of <form>'],
      ['/send-draft', 'formAction of <button>'],
      ['/map.pdf', 'data of <object>'],
      ['/source', 'cite of <blockquote>'],
      ['/icons.svg#star', 'xlink:href of <use>'],
    ]) {
      expect(refusal).toContain(
        `/: ${url} in the ${place} is outside the site, which is at /docs/ — write /docs${url},`,
      );
    }
    // the home page itself, without its slash
    expect(refusal).toContain('/: /docs?sent=1 in the action of <form> is outside the site, which is at /docs/ — write /docs/?sent=1,');
    expect(refusal).not.toContain('/etc/hosts');
    expect(refusal).not.toContain('/api');
  });

  /* The same page at the root of a domain, where every one of those is right. */
  test('and the same site builds at the root of a domain', async () => {
    await buildFixture('unprefixed-urls', { canonicalBase: 'https://site.example' });
  });
});

/* The author has to write the whole URL, so the hint has to give the whole URL. */
test('the hint for a mistyped link has the prefix', async () => {
  await expect(
    buildFixture('dangling-prefixed-href', { canonicalBase }),
  ).rejects.toThrow(
    /\/: link \/docs\/tuning matches no declared route or emitted file — did you mean \/docs\/guide\/tuning\?/,
  );
});

/* The second one parses as a URL, whose scheme is 'localhost'. */
test('an address that is not a full one fails the build, naming it', async () => {
  for (const address of ['site.example/docs', 'localhost:4173/docs']) {
    await expect(buildFixture('minimal', { canonicalBase: address })).rejects.toThrow(
      `canonicalBase is not a full address: ${address} — `,
    );
  }
});

/** Every way that a URL on a page can be wrong for the server: a request that is
    answered with an error, and one for something outside the prefix, which is
    where another site could be. */
function watchForWrongUrls(page: Page, server: FixtureServer): string[] {
  const wrong: string[] = [];
  page.on('response', (res) => {
    if (res.status() >= 400) wrong.push(`${res.url()} — HTTP ${res.status()}`);
  });
  page.on('request', (req) => {
    const url = req.url();
    if (url.startsWith(server.url) && !url.startsWith(`${server.url}/docs/`)) {
      wrong.push(`${url} — outside the prefix`);
    }
  });
  return wrong;
}

/* preview and dev answer the same URLs in the same way, so each claim is made of
   both. This fixture isn't edited, so it is driven in place. */
for (const verb of ['preview', 'dev'] as const) {
  test.describe(`${verb}, on a site with a prefix`, () => {
    let root: string;
    let server: FixtureServer;

    test.beforeAll(async () => {
      root = await buildFixture('prefixed', { canonicalBase });
      server =
        verb === 'preview'
          ? await startPreview(root, 'none', canonicalBase)
          : await startDev(root, canonicalBase);
    });

    test.afterAll(async () => {
      await server.stop();
    });

    test('answers every page, every link on it, and a public/ file', async () => {
      const linked = new Set<string>();
      for (const path of pagePaths) {
        const res = await fetch(`${server.url}${path}`);
        expect(res.status, path).toBe(200);
        for (const m of (await res.text()).matchAll(/<a href="([^"]*)"/g)) linked.add(m[1]!);
      }
      expect([...linked].sort()).toEqual([...pagePaths, '/docs/help/mail#setup'].sort());
      expect((await fetch(`${server.url}/docs/icon.svg`)).status).toBe(200);
    });

    /* The click loads what only a script knows the URL of. The colour is from
       the stylesheet that comes with it. */
    test('gives a browser every page, and everything on it', async ({ page }) => {
      const wrong = watchForWrongUrls(page, server);
      for (const path of pagePaths) {
        await page.goto(`${server.url}${path}`);
        await expect(page.locator('h1')).toContainText('prefixed');
        await expect(page.locator('body')).toHaveCSS('background-image', /paper/);
      }
      const button = page.locator('[data-island="Widget"] button');
      await button.click();
      await expect(button).toHaveText('loaded');
      await expect(button).toHaveCSS('color', 'rgb(0, 100, 0)');
      expect(wrong).toEqual([]);
    });

    /* At any depth, because the page's own URLs can't depend on the one that
       missed. */
    test('returns the notFound page, working, for an unknown URL', async ({ page }) => {
      for (const path of ['/docs/nope', '/docs/no/such/page']) {
        const res = await page.goto(`${server.url}${path}`);
        expect(res?.status(), path).toBe(404);
        await expect(page.locator('h1')).toHaveText('prefixed not found');
        await expect(page.locator('body')).toHaveCSS('background-image', /paper/);
        await page.getByRole('link', { name: 'Go home' }).click();
        await expect(page.locator('h1')).toHaveText('prefixed home');
        expect(page.url()).toBe(`${server.url}/docs/`);
      }
    });

    /* A URL that lacks the prefix has to break here as it does when published.
       The list has a page, a public/ file, a source module that dev serves, and
       the prefix without its slash, which is not the home page's URL. */
    test('answers nothing outside the prefix, and says where the site is', async () => {
      for (const path of ['/', '/help', '/icon.svg', '/src/pack.ts', '/docs', '/docsier/help']) {
        const res = await fetch(`${server.url}${path}`);
        expect(res.status, path).toBe(404);
        expect(await res.text(), path).toContain('The site is at <a href="/docs/">/docs/</a>');
      }
    });

    test('serves the redirect that the build writes', async () => {
      const served = await (await fetch(`${server.url}/docs/old-help`)).text();
      expect(served).toBe(await readFile(join(root, 'out', 'site', 'old-help.html'), 'utf8'));
    });
  });
}

/* The build refuses this site, as the tests above show for others like it. dev
   renders a page without checking its links, so it serves this one. */
test.describe('dev, on a site whose typed URLs lack the prefix', () => {
  let dev: FixtureServer;

  test.beforeAll(async () => {
    dev = await startDev(fixtureRoot('island'), canonicalBase);
  });

  test.afterAll(async () => {
    await dev.stop();
  });

  /* Vite would put the prefix on this src. The image would then load in dev, and
     be missing from the published page. */
  test('leaves a typed URL as typed, and does not answer it', async () => {
    const html = await (await fetch(`${dev.url}/docs/`)).text();
    expect(html).toMatch(/<img\s+src="\/kopi\.svg"/);
    expect((await fetch(`${dev.url}/kopi.svg`)).status).toBe(404);
    expect((await fetch(`${dev.url}/docs/kopi.svg`)).status).toBe(200);
  });

  /* The list that dev shows where a site declares no notFound page. */
  test('links its list of routes to their URLs', async () => {
    const res = await fetch(`${dev.url}/docs/nope`);
    expect(res.status).toBe(404);
    expect(await res.text()).toContain('<a href="/docs/widget">/widget</a>');
  });
});

/** Two writes to one path inside about 50ms reach the watcher as one event
    (vite 8.4.6, measured in dev.test.ts). */
const settle = (): Promise<void> => new Promise((r) => setTimeout(r, 300));

/* The overlay and the reload both come from Vite's client, which dev serves
   under the prefix as well. Edits source, so it drives a copy. */
test('dev shows an error on a site with a prefix, and reloads the page when it is fixed', async ({
  page,
}) => {
  const root = await workingCopy('prefixed');
  const file = join(root, 'src', 'help', 'index.tsx');
  const source = await readFile(file, 'utf8');
  await writeFile(file, `${source}\nthis is not typescript(\n`, 'utf8');
  const dev = await startDev(root, canonicalBase);
  try {
    await page.goto(`${dev.url}/docs/help`);
    await expect(page.locator('vite-error-overlay')).toBeVisible();
    await settle();
    await writeFile(file, source, 'utf8');
    await expect(page.locator('h1')).toHaveText('prefixed help');
  } finally {
    await dev.stop();
  }
});
