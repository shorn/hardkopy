/* A page reaches the browser as React rendered it, though it is read into a tree
   and written again on the way (internal/page/page-tree.ts). Only a browser shows
   that: it parses the text as readers' browsers do, and it runs React's own
   comparison of an island's markup with what React would have rendered. */
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { buildFixture, fixtureRoot } from './fixture.ts';
import { startDev, startPreview, type FixtureServer } from './server.ts';

const pages: Record<string, { start: () => Promise<FixtureServer>; path: string }> = {
  'a built page': { start: async () => startPreview(await buildFixture('exact-markup')), path: '/' },
  // React only reports a changed attribute in dev, so that half of the claim is
  // visible from these two alone.
  'a page in dev': { start: () => startDev(fixtureRoot('exact-markup')), path: '/' },
  // Vite changes the URLs of a page like this one (internal/build/dev-server.ts).
  'a page in dev with a prefix': {
    start: () => startDev(fixtureRoot('exact-markup'), 'https://example.com/docs'),
    path: '/docs/',
  },
};

for (const [name, { start, path }] of Object.entries(pages)) {
  test(`${name} is the page that React rendered`, async ({ page }) => {
    const server = await start();
    try {
      // Only React's reports, which all name hydration. Vite can fail a request
      // and reload the page while it prepares a package that it hasn't seen yet.
      const mismatches: string[] = [];
      page.on('console', (message) => {
        if (/hydrat/i.test(message.text())) mismatches.push(message.text());
      });
      await page.goto(`${server.url}${path}`);

      // The click works only once React has taken over the island, which is when
      // it would have reported a mismatch.
      const button = page.locator('[data-island="hydrateExact"] button');
      await expect(async () => {
        await button.click();
        await expect(button).toHaveText('state: on', { timeout: 200 });
      }).toPass();
      expect(mismatches).toEqual([]);

      const found = await page.evaluate(() => ({
        description: document.head.querySelector('meta[name="description"]')?.getAttribute('content'),
        // Vite leaves a space where it takes off its own attribute (vite 8.0.16).
        headNoscript: document.head.querySelector('noscript')?.textContent?.replace(' >', '>'),
        bodyNoscript: document.querySelector('main > noscript')?.textContent,
        style: document.head.querySelector('style')?.textContent,
        script: (window as unknown as { link?: string }).link,
        sample: document.querySelector('#sample')?.textContent,
        field: document.querySelector<HTMLTextAreaElement>('#field')?.value,
        select: document.querySelector('select > button')?.textContent,
        template: Array.from(
          document.querySelector('template')?.content.querySelectorAll('pre, select > button') ?? [],
          (element) => element.textContent,
        ),
        sealedMarks: document.querySelectorAll('[data-hardkopy-sealed]').length,
      }));
      expect(found).toEqual({
        description: 'after the noscript',
        headNoscript: '<img src="data:," alt="">',
        bodyNoscript:
          '<select><button>choose without scripts</button><option>one</option></select>',
        style: 'main > p::before { content: "<&"; }',
        script: '<a href="/nowhere">&amp;</a>',
        sample: '\n<a href="/nowhere"> &amp; data-island="Nobody"',
        field: '\nsecond line',
        select: 'choose',
        template: ['\ninert', 'inert'],
        sealedMarks: 0,
      });
    } finally {
      await server.stop();
    }
  });
}

/* Visible in the text of the page, so this half needs no browser. */
test('a custom element keeps the names and the values of its attributes', async () => {
  const root = await buildFixture('custom-element');
  const html = await readFile(join(root, 'out', 'site', 'index.html'), 'utf8');
  expect(/<main>(.*)<\/main>/s.exec(html)?.[1]).toBe(
    '<my-chart dataset="x" datasource="/api?a=1&#x26;b=&#x22;2&#x22;" data--foo="1" data-row-count="3" ' +
      'classname="c" class="d" htmlfor="h" checked="checked" height="010">' +
      '<p>inside</p><my-axis datamin="0"></my-axis></my-chart>' +
      // The first is the name to save the file as, though it's also the attribute's.
      '<a download="download" href="/">save</a><a download="a.txt" href="/">save</a>',
  );
});
