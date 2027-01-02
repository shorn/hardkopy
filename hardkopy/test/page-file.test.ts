/* A page's file can be anywhere and called anything, so what a link means by a file
   is worked out from the pages that the site declares (internal/site/source-link.ts). The
   first half is contract family. The second is dev, because dev makes the model again
   while the files under it change (doc/code/testing.md). */
import { cp, mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { buildFixture, buildSite, editSitemap, workingCopy } from './fixture.ts';
import { startDev, type FixtureServer } from './server.ts';

const linksIn = (html: string): string[] =>
  [...html.matchAll(/<a href="([^"]*)"/g)].map((m) => m[1] ?? '');

const linksOfHome = [
  '/guide/what', '/guide/what', '/guide/what#place', '/named', '/named',
  '/guide/what', // routeTo
];

test('pages that share a folder build, and every way to name a page leads to it', async () => {
  const root = await buildFixture('shared-folder');
  const page = (file: string): Promise<string> => readFile(join(root, 'out', 'site', file), 'utf8');
  expect(linksIn(await page('index.html'))).toEqual(linksOfHome);
  expect(linksIn(await page('guide/what.html'))).toEqual(['/guide/why']);
  expect(linksIn(await page('guide/why.html'))).toEqual(['/guide/what']);
});

test('a page that only shows the text of a .md file is not what a link to that file means', async () => {
  const root = await workingCopy('shared-folder');
  const file = join(root, 'src', 'guide', 'why.tsx');
  const why = await readFile(file, 'utf8');
  await writeFile(file, `import text from './what.md?raw';\n${why.replace('{why()}', '{why()}<pre>{text}</pre>')}`, 'utf8');
  await buildSite(root);
  const html = (name: string): Promise<string> => readFile(join(root, 'out', 'site', name), 'utf8');
  expect(await html('guide/why.html')).toContain('<pre>What it is. [Why?](./why.md)');
  expect(linksIn(await html('index.html'))).toEqual(linksOfHome);
});

test("a page's file can be outside the site's own folder", async () => {
  const root = await workingCopy('shared-folder');
  const elsewhere = join(root, '..', 'shared-elsewhere');
  await rm(elsewhere, { recursive: true, force: true });
  await cp(join(root, 'src', 'guide', 'part'), elsewhere, { recursive: true });
  await writeFile(join(elsewhere, 'part.md'), '[What?](../shared-folder/src/guide/what.md)\n', 'utf8');
  const page = await readFile(join(elsewhere, 'index.tsx'), 'utf8');
  await writeFile(join(elsewhere, 'index.tsx'), page.replace(/export const body.*/, "export { default as body } from './part.md';"), 'utf8');
  await editSitemap(root, './guide/part/index.tsx', '../../shared-elsewhere/index.tsx');
  await editSitemap(root, 'part,\n', "{ ...part, route: '/part' },\n");
  await writeFile(join(root, 'src', 'links.md'), '[part](../../shared-elsewhere/part.md)\n', 'utf8');
  await buildSite(root);
  const html = (file: string): Promise<string> => readFile(join(root, 'out', 'site', file), 'utf8');
  expect(linksIn(await html('index.html'))).toEqual(['/part', '/guide/what']);
  expect(linksIn(await html('part.html'))).toEqual(['/guide/what']);
});

/* Each of these names something that's there, and that isn't one page. The
   error has to say which link it is, and what the author can write instead. */
test.describe('a reference that does not mean one page is refused', () => {
  const what = 'the page /guide/what (src/guide/what.tsx)';
  const why = 'the page /guide/why (src/guide/why.tsx)';
  const write = 'write the file or the address of the one that you mean';
  const partOfNotFound = "it's part of the not-found page, which has no address";
  const secondPageOf = (page: string) => (root: string): Promise<void> =>
    editSitemap(root, 'part,\n', `part,\n{ ...${page}, route: '/again' },\n`);

  for (const [name, link, change, refusal] of [
    [
      'a folder with pages in it', './guide/', undefined,
      "src/guide is not a page — link to a page's file, such as src/guide/my page.md or src/guide/what.md or src/guide/why.md",
    ],
    [
      'a folder with one page in it', './guide/part/', undefined,
      "src/guide/part is not a page — link to a page's file, such as src/guide/part/index.tsx",
    ],
    [
      'a folder beside the page with its name', './guide/what/',
      async (root) => void (await mkdir(join(root, 'src', 'guide', 'what'))),
      "src/guide/what is not a page — link to a page's file, such as src/guide/what.md",
    ],
    [
      'a .md file that a component imports', './guide/note.md', undefined,
      "src/guide/note.md is not a page — no page's own file imports it",
    ],
    [
      "a .md file that another page imports from the page's folder", './guide/what.md',
      async (root) => {
        const file = join(root, 'src', 'guide', 'why.tsx');
        await writeFile(file, `import './what.md';\n${await readFile(file, 'utf8')}`, 'utf8');
      },
      `src/guide/what.md could mean ${what} or ${why} — ${write}`,
    ],
    [
      'the file of two pages', './guide/why.tsx', secondPageOf('why'),
      `src/guide/why.tsx could mean ${why} or the page /again (src/guide/why.tsx) — write the address of the one that you mean`,
    ],
    [
      'the not-found page', './guide/not-found.tsx', undefined,
      `src/guide/not-found.tsx is not a page — ${partOfNotFound}`,
    ],
    [
      'a .md file that the not-found page imports', './guide/not-found.md', undefined,
      `src/guide/not-found.md is not a page — ${partOfNotFound}`,
    ],
  ] as [string, string, ((root: string) => Promise<void>) | undefined, string][]) {
    test(name, async () => {
      const root = await workingCopy('shared-folder');
      await writeFile(join(root, 'src', 'links.md'), `[link](${link})\n`, 'utf8');
      await change?.(root);
      await expect(buildSite(root)).rejects.toThrow(
        `/: md link (${link}) in src/links.md: ${refusal}`,
      );
    });
  }

  test('the file of two pages, given to routeTo', async () => {
    const root = await workingCopy('shared-folder');
    await writeFile(join(root, 'src', 'links.md'), 'No links.\n', 'utf8');
    await secondPageOf('what')(root);
    await expect(buildSite(root)).rejects.toThrow(
      `[prerender] /: routeTo: src/guide/what.tsx could mean ${what} or the page /again (src/guide/what.tsx) — write the address of the one that you mean`,
    );
  });

  /* It isn't an escape, so it can't be read as one. */
  test('a file that is not there, with a % in its name', async () => {
    const root = await workingCopy('shared-folder');
    await writeFile(join(root, 'src', 'links.md'), '[link](./100%.md)\n', 'utf8');
    await expect(buildSite(root)).rejects.toThrow(
      "md link (./100%25.md) in src/links.md: there's no file at src/100%.md",
    );
  });
});

/* Dev keeps Vite's graph of modules for the whole session, and what a `.md` file
   belongs to is read from that. So each of these edits must leave nothing behind. */
test.describe('dev follows a page to where its file is now', () => {
  let root: string;
  let server: FixtureServer;
  const inSrc = (...path: string[]): string => join(root, 'src', ...path);
  const linksAt = async (route: string): Promise<string[]> =>
    linksIn(await (await fetch(`${server.url}${route}`)).text());
  /** Dev notices an edit some time after it's made (dev.test.ts). */
  const settle = (): Promise<void> => new Promise((r) => setTimeout(r, 300));

  test.beforeEach(async () => {
    root = await workingCopy('shared-folder');
    server = await startDev(root);
  });

  test.afterEach(async () => {
    await server.stop();
  });

  test('a link to a page that nobody has asked for yet', async () => {
    expect(await linksAt('/')).toEqual(linksOfHome);
  });

  /* Vite's graph doesn't say that the sitemap imports these pages, because it can't
     tell what a computed import() leads to (vite 8.0.16). It has the pages themselves,
     and what they import. */
  test('a page that the sitemap loads with a computed import()', async () => {
    for (const name of ['what', 'why']) {
      await editSitemap(
        root,
        `import * as ${name} from './guide/${name}.tsx';`,
        `const ${name} = await import(new URL('./guide/' + '${name}.tsx', import.meta.url).href);`,
      );
    }
    await buildSite(root);
    const built = await readFile(join(root, 'out', 'site', 'guide', 'what.html'), 'utf8');
    expect(linksIn(built)).toEqual(['/guide/why']);
    await settle();
    await expect.poll(() => linksAt('/guide/what')).toEqual(['/guide/why']);
  });

  test('a page that is added', async () => {
    expect(await linksAt('/')).toEqual(linksOfHome);
    await writeFile(inSrc('guide', 'new.md'), 'New. [What?](./what.md)\n', 'utf8');
    const page = await readFile(inSrc('guide', 'my page.tsx'), 'utf8');
    await writeFile(inSrc('guide', 'new.tsx'), page.replaceAll('my page', 'new'), 'utf8');
    await settle();
    await editSitemap(root, "import links from", "import * as added from './guide/new.tsx';\nimport links from");
    await editSitemap(root, 'part,\n', 'part,\nadded,\n');
    await writeFile(inSrc('links.md'), '[new](./guide/new.md)\n', 'utf8');
    await settle();

    await expect.poll(() => linksAt('/')).toEqual(['/guide/new', '/guide/what']);
    expect(await linksAt('/guide/new')).toEqual(['/guide/what']);
  });

  test("a page that's renamed, and keeps the .md file that other pages link to", async () => {
    expect(await linksAt('/guide/what')).toEqual(['/guide/why']);
    await rename(inSrc('guide', 'why.tsx'), inSrc('guide', 'reason.tsx'));
    await settle();
    await editSitemap(root, './guide/why.tsx', './guide/reason.tsx');
    await settle();

    await expect.poll(() => linksAt('/guide/what')).toEqual(['/guide/reason']);
    expect((await fetch(`${server.url}/guide/why`)).status).toBe(404);
  });

  /* The old file is still there, and still in Vite's graph as an importer. */
  test("a page that's replaced by a copy in another folder", async () => {
    expect(await linksAt('/guide/what')).toEqual(['/guide/why']);
    const page = await readFile(inSrc('guide', 'why.tsx'), 'utf8');
    await writeFile(inSrc('reason.tsx'), page.replaceAll("'./", "'./guide/"), 'utf8');
    await settle();
    await editSitemap(root, './guide/why.tsx', './reason.tsx');
    await settle();

    await expect.poll(() => linksAt('/guide/what')).toEqual(['/reason']);
  });

  test("a page that stops importing the .md file, and then imports it again", async () => {
    const file = inSrc('guide', 'why.tsx');
    const source = await readFile(file, 'utf8');
    expect(await linksAt('/guide/what')).toEqual(['/guide/why']);
    await writeFile(file, source.replace("import why from './why.md'", 'const why = () => null'), 'utf8');
    await settle();
    await expect
      .poll(async () => (await fetch(`${server.url}/guide/what`)).text())
      .toContain("src/guide/why.md is not a page — no page's own file imports it");

    await writeFile(file, source, 'utf8');
    await settle();
    await expect.poll(() => linksAt('/guide/what')).toEqual(['/guide/why']);
  });
});
