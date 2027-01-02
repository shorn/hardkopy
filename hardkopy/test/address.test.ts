/* Every address that a site uses leads somewhere (internal/site/look-up.ts), and a build
   refuses one that doesn't, wherever it is. Contract family, but for one claim: only
   a browser shows that what the build accepts is really there (doc/code/testing.md). */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { buildFixture, buildSite, editSitemap, problemsIn, workingCopy } from './fixture.ts';
import { startDev, startPreview } from './server.ts';

const refusalOf = async (build: Promise<unknown>): Promise<string> =>
  build.then(
    () => 'nothing was refused',
    (err: Error) => err.message,
  );

/* The fixture has every kind of address that a real site has. The checks must not
   depend on which address it's built for, or on there being one. */
test('a site with every kind of good address builds, whichever address it is for', async () => {
  await buildFixture('addresses');
  await buildFixture('addresses', { canonicalBase: 'https://test.kopi.example' });
  await buildFixture('addresses', { canonicalBase: 'https://kopi.example/' });
});

/* Dev runs the checks on every page that it's asked for, so this shows that they
   accept the site there too. */
for (const [verb, start] of Object.entries({ preview: startPreview, dev: startDev })) {
  test(`a browser finds everything on that site, from ${verb}`, async ({ page }) => {
    const server = await start(await buildFixture('addresses'));
    try {
      const missing: string[] = [];
      page.on('response', (res) => {
        if (res.url().startsWith(server.url) && res.status() >= 400) missing.push(res.url());
      });
      for (const path of ['/', '/guide', '/guide/part', '/caf%C3%A9']) {
        await page.goto(`${server.url}${path}`);
        await expect(page.locator('body')).toHaveCSS('background-image', /a\(b\)\.svg/);
        const links = await page.evaluate(() => Array.from(document.links, ({ href }) => href));
        for (const link of links.filter((href) => href.startsWith(server.url))) {
          if ((await fetch(link)).status !== 200) missing.push(link);
        }
      }
      // The site says that it doesn't build the first, and a build without a
      // canonicalBase leaves out the second.
      expect(missing.sort()).toEqual([`${server.url}/api/contact?to=me`, `${server.url}/sitemap.xml`]);
    } finally {
      await server.stop();
    }
  });
}

test('an address that leads nowhere is refused, wherever and however it is written', async () => {
  const refusal = await refusalOf(
    buildFixture('broken-addresses', { canonicalBase: 'https://kopi.example/docs' }),
  );
  const nowhere = "isn't on the site or in externalUrls";
  const noFile = `${nowhere} — there's no such file in public/`;
  const elsewhere = 'or a full address if it belongs to another site';
  const unreadable = "isn't an address that a browser can read — check the website's name in it";
  const relative =
    "is relative, so it leads somewhere different from each address that it's read at — start it with /docs/ or https://";
  expect(problemsIn(refusal).map((line) => line.trim())).toEqual([
    '[compose] the site has problems:',
    `externalUrls.api: api/contact ${relative}`,
    "externalUrls.github: https:/github.com isn't a full address — write https://github.com",
    `feed /feed.atom: entry "https://test.kopi.example/nope": link https://test.kopi.example/nope ${nowhere}`,
    `feed /feed.atom: entry "sectoin": link https://kopi.example/docs/sectoin ${nowhere} — did you mean /docs/section?`,
    'feed /feed.atom: entry "/section#abcent": link https://kopi.example/docs/section#abcent — /section has no id "abcent"',
    `feed /feed.atom: entry "https://git hub.com": link https://git hub.com ${unreadable}`,
    // each place on a page
    `/: https://kopi.example/docs/canonical in the href of <link> ${nowhere}`,
    `/: /docs/preload.png in the imageSrcSet of <link> ${noFile}`,
    `/: https://test.kopi.example/og.png in the content of <meta> ${noFile}`,
    ...['url', 'audio', 'video', 'video-secure-url'].map((name) => `/: /docs/og-${name} in the content of <meta> ${nowhere}`),
    ...['image-src', 'player', 'player-stream'].map((name) => `/: /docs/twitter-${name} in the content of <meta> ${nowhere}`),
    `/: /docs/refresh in the content of <meta> ${nowhere}`,
    `/: /docs/import.css in the <style> ${noFile}`,
    `/: /docs/style.png in the <style> ${noFile}`,
    `/: /docs/logoo.svg in the src of <img> ${nowhere} — did you mean /docs/logo.svg?`,
    `/: /docs/srcset.png in the srcSet of <img> ${noFile}`,
    `/: /docs/script.js in the src of <script> ${noFile}`,
    `/: /docs/frame in the src of <iframe> ${nowhere}`,
    `/: /docs/poster.png in the poster of <video> ${noFile}`,
    `/: /docs/object.pdf in the data of <object> ${noFile}`,
    `/: /docs/submit in the action of <form> ${nowhere}`,
    `/: /docs/formaction in the formAction of <button> ${nowhere}`,
    `/: link /docs/area ${nowhere}`,
    `/: /docs/sprite.svg#icon in the xLinkHref of <use> ${noFile}`,
    `/: /docs/inline (1).png in the style of <div> ${noFile}`,
    // each way for a link to be wrong
    `/: link nope leads to /docs/nope, which ${nowhere}`,
    `/: link ./sectoin leads to /docs/sectoin, which ${nowhere} — did you mean /docs/section?`,
    `/: link ../outside is outside the site, which is at /docs/ — write /docs/outside, ${elsewhere}`,
    `/: link /section is outside the site, which is at /docs/ — write /docs/section, ${elsewhere}`,
    `/: link /docs is outside the site, which is at /docs/ — write /docs/, ${elsewhere}`,
    `/: link /docs/section/ ${nowhere} — did you mean /docs/section?`,
    `/: link /docs/demo/ ${nowhere} — a folder has no address, so write /docs/demo/index.html`,
    // there are more of them
    `/: link /docs/demo/v5/index.html ${nowhere} — did you mean /docs/demo/v1/index.html or /docs/demo/v2/index.html or /docs/demo/v3/index.html?`,
    `/: link /docs//section ${nowhere} — did you mean /docs/section?`,
    "/: link /docs/section.html names a page's file, not its URL — link /docs/section",
    // a folder of the project
    `/: link /docs/src/section ${nowhere} — did you mean /docs/section?`,
    '/: link /docs/old points at a redirect — link its target /docs/section directly',
    '/: link /docs/section#abcent — /section has no id "abcent"',
    '/: link ?page=2#absent — this page has no id "absent"',
    // the id is in a <template>, and the name isn't on an <a>
    '/: link #template — this page has no id "template"',
    '/: link #field — this page has no id "field"',
    `/: link https://kopi.example/docs/nope ${nowhere}`,
    `/: link http://test.kopi.example/nope ${nowhere}`,
    '/: link //test.kopi.example/old points at a redirect — link its target /docs/section directly',
    '/: link https://test.kopi.example/section#absent — /section has no id "absent" — did you mean "absence"?',
    "/: link /docs/100%.svg has a % that isn't part of an escape such as %20 — write %25 for a %",
    "/: link /docs/50%off has a % that isn't part of an escape such as %20 — write %25 for a %",
    "/: link /docs/assets/image/photo-0badcafe.png is the address of an image that isn't published — import the image at the top of a file, because import() can be too late, and use the address that the import gives",
    "/: link htps://github.com isn't a full address — write https://github.com",
    "/: link hptts://github.com isn't a full address — write https://github.com",
    "/: link https:/github.com isn't a full address — write https://github.com",
    "/: link https:github.com isn't a full address — write https://github.com",
    "/: link https:///github.com isn't a full address — write https://github.com",
    `/: link https://git hub.com ${unreadable}`,
    "/: link ttps://github.com isn't a full address — write https://github.com",
    "/: link localhost:4173/x isn't a full address — write https:// or http:// in front of it",
    `/: link github.com/shorn leads to /docs/github.com/shorn, which ${nowhere} — for another website, write https://github.com/shorn`,
    `/: link www.github.com leads to /docs/www.github.com, which ${nowhere} — for another website, write https://www.github.com`,
    '/: link /docs/section\u00a0 starts or ends with a space that a browser keeps, such as &nbsp; — delete it',
    `/, /section, /404: link /docs/in-the-layout ${nowhere}`,
    '/section: /docs/ in the href of <base> changes where the other addresses on the page lead, and a link to a #fragment too — ' +
      'take it out, and write each address in full. A site in a folder of its domain gives the folder in canonicalBase',
    `/section: link ./other leads to /docs/other, which ${nowhere}`,
    `/404: link section ${relative}`,
    // the compiled stylesheet, and the one from public/
    expect.stringMatching(
      /^assets\/chrome-\S+\.css: url\(\.\/absent \(1\)\.png\) names no file, as a path from the stylesheet that it's written in — write the path of a file in src\/ /,
    ),
    expect.stringMatching(/^assets\/chrome-\S+\.css: url\(\/docs\/absent\.png\) isn't on the site/),
    `old.css: url(/logo.svg) is outside the site, which is at /docs/ — write /docs/logo.svg, ${elsewhere}`,
    `old.css: url(./logoo.svg) leads to /docs/logoo.svg, which ${nowhere} — did you mean /docs/logo.svg?`,
  ]);
});

/* A mistake in the layout is on every page. */
test('a problem that many pages have is reported once', async () => {
  const root = await workingCopy('addresses');
  await editSitemap(root, '<body>{body}</body>', '<body>{body}<a href="#nope">x</a><a href="https://kopi.example/nope">y</a></body>');
  const refusal = await refusalOf(buildSite(root));
  expect(refusal).toContain('\n  /, /guide, /guide/part and 2 more: link #nope — this page has no id "nope"\n');
  expect(refusal).toContain(
    "\n  /, /guide, /guide/part and 2 more: link https://kopi.example/nope isn't on the site or in externalUrls",
  );
});

/* Vite's dev server answers these. The message has to say what to do, because nothing
   in the source looks wrong. */
test('a file that is imported and not published is refused, saying what to do', async () => {
  const root = await workingCopy('unpublished-import');
  const refusal = await refusalOf(buildSite(root));
  const inPublic = (file: string, address: string): string =>
    `is where src/${file} is in the project, and it isn't published there — ` +
    `put it in public/ as ${file}, and import it from there. From anywhere else, an import only publishes an image (.png, .jpg, .gif, .svg), and not one with a query such as ?url`;
  expect(problemsIn(refusal).slice(1).map((line) => line.trim())).toEqual([
    `/: /src/photo.webp in the src of <img> ${inPublic('photo.webp', '/photo.webp')}`,
    `/: /src/dot.png in the src of <img> ${inPublic('dot.png', '/dot.png')}`,
    expect.stringMatching(/^\/: file:\/\/\/\S+\/src\/photo\.webp in the src of <img> is a file on this computer/),
    `/: link /src/my%20notes.pdf is where src/my notes.pdf is in the project, and it isn't published there — ` +
      'put it in public/ as my-notes.pdf, and import it from there. From anywhere else, an import only publishes an image (.png, .jpg, .gif, .svg), and not one with a query such as ?url',
  ]);
});

test('a build for an address that the site does not list is refused, saying where to list it', async () => {
  await expect(buildFixture('minimal', { canonicalBase: 'https://kopi.example' })).rejects.toThrow(
    "this build is for https://kopi.example, which isn't in siteUrls in the sitemap — list every address that the site is published at: siteUrls: ['https://kopi.example']",
  );
  // The folder and the scheme are parts of the address.
  for (const canonicalBase of ['https://site.example', 'http://site.example/docs']) {
    await expect(buildFixture('redirects', { canonicalBase })).rejects.toThrow(
      `this build is for ${canonicalBase}, which isn't in siteUrls`,
    );
  }
});

/* One rule for both, so markdown can use everything that a page can, and nothing
   more. What's under /assets/ is the build's own. The page renders with a broken link
   on it, so one build finds them all. */
test('a link in markdown follows the same rule, and a message names its file', async () => {
  const root = await workingCopy('linked');
  const sitemap = join(root, 'src', 'sitemap.tsx');
  const source = await readFile(sitemap, 'utf8');
  await writeFile(sitemap, source.replace('export default {', "export default {\n  externalUrls: { api: '/api/contact' },"), 'utf8');
  await mkdir(join(root, 'public'), { recursive: true });
  await writeFile(join(root, 'public', 'café.txt'), 'x', 'utf8');
  const prose = join(root, 'src', 'one', 'prose.md');

  await writeFile(prose, '[a](/api/contact) [b](/caf%C3%A9.txt) [c](/café.txt) [d](/two?x=1#details)\n', 'utf8');
  await buildSite(root);

  await writeFile(prose, '[a](/assets/nope.js) [b](/absent) [c](/two#nope) [d](../two/index.tsx#nope) [e](#absent) [f](https:/x.com) [g](./nope.md) [h](../two)\n', 'utf8');
  const refusal = await refusalOf(buildSite(root));
  expect(problemsIn(refusal).slice(1)).toEqual([
    "  /one: md link (/assets/nope.js) in src/one/prose.md isn't on the site or in externalUrls — there's no such file in public/",
    "  /one: md link (/absent) in src/one/prose.md isn't on the site or in externalUrls",
    '  /one: md link (/two#nope) in src/one/prose.md and md link (../two/index.tsx#nope) in src/one/prose.md — /two has no id "nope"',
    '  /one: md link (#absent) in src/one/prose.md — this page has no id "absent"',
    "  /one: md link (https:/x.com) in src/one/prose.md isn't a full address — write https://x.com",
    "  /one: md link (./nope.md) in src/one/prose.md: there's no file at src/one/nope.md",
    "  /one: md link (../two) in src/one/prose.md: src/two is not a page — link to a page's file, such as src/two/index.tsx",
  ]);
});
