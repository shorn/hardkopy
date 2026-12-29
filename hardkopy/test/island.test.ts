/* What a site's browser code does, on the site in fixture/browser-code. Contract family: which
   mistakes stop the build. Then artifact and dev: what a browser makes of it, which has to be
   the same in both (doc/code/testing.md). The mistakes that tsc finds are in
   island-types.tsx. */
import { cp, readdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { buildSite, workingCopy } from './fixture.ts';
import { startDev, startPreview, type FixtureServer } from './server.ts';

const canonicalBase = 'https://site.example/docs';

/** A text in a file, and what goes in its place. Without a `from`, `to` is a new file. */
type Edit = readonly [file: string, from: string, to: string];

async function siteWith(edits: readonly Edit[]): Promise<string> {
  const root = await workingCopy('browser-code');
  for (const [file, from, to] of edits) {
    const path = join(root, file);
    const source = from === '' ? '' : await readFile(path, 'utf8');
    if (!source.includes(from)) throw new Error(`${file} doesn't have this in it: ${from}`);
    await writeFile(path, source.replace(from, () => to), 'utf8');
  }
  return root;
}

const refusalWith = async (edits: readonly Edit[]): Promise<string> =>
  buildSite(await siteWith(edits), { canonicalBase }).then(
    () => 'nothing was refused',
    (err: Error) => err.message,
  );

/** Gives the counter to a function of the site's own, which calls the one that hydrates. */
const hydrateInOwnFunction: readonly Edit[] = [
  ['src/counter-browser.ts', 'import { browserFunction }', 'import { browserFunction, type FunctionRenderedElement }'],
  [
    'src/counter-browser.ts', 'browserFunction(import.meta, hydrateWithReact(Counter))',
    `browserFunction(import.meta, (island: FunctionRenderedElement, props: { start: number }) => {
  void hydrateWithReact(Counter)(island, props);
  island.title = 'from a function of its own';
})`,
  ],
];

const inLoad = (code: string): Edit => ['src/load.ts', "import './load.css';", `import './load.css';\n${code}`];
const makeFunction = "import { browserFunction } from '#hardkopy/browser/browser-function.ts';\n";

const mistakes: Record<string, { edits: readonly Edit[]; refusal: string }> = {
  "browser code that imports a module of node's": {
    edits: [inLoad("import { readFileSync } from 'node:fs';\nexport const read = () => readFileSync('x');")],
    refusal: 'src/load.ts runs in the browser, and it imports node:fs, which only exists in the build',
  },
  "browser code that imports a module of node's by its short name": {
    edits: [inLoad("import { join } from 'path';\nexport const path = () => join('x');")],
    refusal: 'src/load.ts runs in the browser, and it imports path, which only exists in the build',
  },
  'browser code that imports what only works in the build': {
    edits: [inLoad("import { Island } from '#hardkopy/build-library/island.tsx';\nexport const it = () => Island;")],
    refusal: 'src/load.ts runs in the browser, and it imports #hardkopy/build-library/island.tsx, which only works in the build',
  },
  "browser code that imports more than the address from a page's file": {
    edits: [inLoad("import { metadata } from './other.tsx';\nexport const it = () => metadata;")],
    refusal: "src/load.ts runs in the browser, and it imports metadata from src/other.tsx. That's a page's own file",
  },
  'browser code that imports a whole page': {
    edits: [inLoad("import * as page from './other.tsx';\nexport const it = () => page.metadata;")],
    refusal: "src/load.ts runs in the browser, and it imports * from src/other.tsx. That's a page's own file",
  },
  'browser code that imports a file which is two pages': {
    edits: [
      inLoad("import { src as twice } from './twice.tsx';\nexport const it = () => routeTo(twice);"),
      ['src/twice.tsx', '', "export const src = import.meta;\nexport const metadata = { title: 'Twice' };\nexport const body = () => <h1>Twice</h1>;\n"],
      ['src/sitemap.tsx', "import * as other", "import * as twice from './twice.tsx';\nimport * as other"],
      ['src/sitemap.tsx', "    { route: '/other'", "    { route: '/one', ...twice },\n    { route: '/two', ...twice },\n    { route: '/other'"],
    ],
    refusal: 'code that runs in the browser imports src/twice.tsx, which has no address: src/twice.tsx could mean',
  },
  "browser code that imports a page which isn't in the sitemap": {
    edits: [
      inLoad("import { src as lost } from './lost.ts';\nexport const it = () => routeTo(lost);"),
      ['src/lost.ts', '', 'export const src = import.meta;\n'],
    ],
    refusal: "src/lost.ts says that it's a page, with src = import.meta, and code that runs in the browser imports it",
  },
  "an import of a file that isn't in public/": {
    edits: [['src/word.ts', 'word.json', 'wrod.json']],
    refusal: "src/word.ts imports ../public/wrod.json, and there's no file at public/wrod.json",
  },
  "an island whose function isn't exported": {
    edits: [
      ['src/load.ts', 'export const fail =', 'export const wrapped = () => fail;\nconst fail ='],
      ['src/home.tsx', '{ fail, ', '{ wrapped, '],
      ['src/home.tsx', 'runInBrowser={fail}', 'runInBrowser={wrapped()}'],
    ],
    refusal: "src/load.ts that the file doesn't export — export it",
  },
  "an island whose function is in the page's own file": {
    edits: [
      ['src/home.tsx', 'export const src', `${makeFunction}export const here = browserFunction(import.meta, () => {});\nexport const src`],
      ['src/home.tsx', 'runInBrowser={fail}', 'runInBrowser={here}'],
    ],
    refusal: "[prerender] /: <Island>: here is in a page's own file, and that never goes to the browser",
  },
  'browser code that uses document outside its function': {
    edits: [inLoad('export const title = document.title;')],
    refusal: 'document is not defined',
  },
  'routeTo outside a function': {
    edits: [inLoad('export const early = routeTo(other);')],
    refusal: "routeTo can't be called at the top of a file",
  },
};

for (const [mistake, { edits, refusal }] of Object.entries(mistakes)) {
  test(`${mistake} is refused`, async () => {
    expect(await refusalWith(edits)).toContain(refusal);
  });
}

test('a mistake in an island is known to be where the island is written', async () => {
  const refusal = await refusalWith([['src/home.tsx', '    <PageScript src={siteStarter} />\n', '']]);
  const lines = (await readFile(join(await workingCopy('browser-code'), 'src', 'home.tsx'), 'utf8')).split('\n');
  const line = lines.findIndex((it) => it.includes('<FunctionRenderedIsland')) + 1;
  expect(refusal).toMatch(new RegExp(`\\n +at src/home\\.tsx:${line}$`));
});

/* A site that links to a local Hardkopy has a React of its own beside Hardkopy's. A hook
   finds nothing if one of them renders a component that uses the other. This is only tried in
   dev, because that's a process of its own, and Playwright changes what `require` does in
   this one. */
test("Hardkopy uses the site's copy of React, if there are two", async ({ page }) => {
  const root = await siteWith([]);
  const hardkopyRequire = createRequire(import.meta.url);
  for (const name of ['react', 'react-dom', 'scheduler']) {
    const from = dirname(createRequire(hardkopyRequire.resolve('react-dom')).resolve(`${name}/package.json`));
    await cp(from, join(root, 'node_modules', name), { recursive: true });
  }
  const server = await startDev(root, canonicalBase);
  try {
    await page.goto(`${server.url}/docs/`);
    await expect(page.locator('[data-island="hydrateCounter"] button')).toHaveText('count: 3');
    const replaced = page.locator('[data-island="replaceCounter"]');
    await replaced.scrollIntoViewIfNeeded();
    await replaced.getByRole('button').click();
    await expect(replaced.getByRole('button')).toHaveText('count: 8');
  } finally {
    await server.stop();
  }
});

test('React takes over the HTML in a function of the site\'s own too', async ({ page }) => {
  const root = await siteWith(hydrateInOwnFunction);
  await buildSite(root, { canonicalBase });
  const server = await startPreview(root, canonicalBase);
  try {
    const errors: string[] = [];
    page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
    await page.goto(`${server.url}/docs/`, { waitUntil: 'networkidle' });
    const island = page.locator('[title="from a function of its own"]');
    await page.locator('[data-island="hydrateCounter"] button').click();
    await island.getByRole('button').click();
    await expect(island.getByRole('button')).toHaveText('count: 4');
    expect(errors.filter((it) => it.includes('React found'))).toEqual([]);
  } finally {
    await server.stop();
  }
});

test('an error in a React component names the island, and the site can still collect it', async ({ page }) => {
  const root = await siteWith([
    ['src/Counter.tsx', '  return (', "  if (count === start + 1) throw new Error('too many');\n  return ("],
  ]);
  await buildSite(root, { canonicalBase });
  const server = await startPreview(root, canonicalBase);
  try {
    const said: string[] = [];
    const collected: string[] = [];
    page.on('console', (message) => message.type() === 'error' && said.push(message.text()));
    page.on('pageerror', (error) => collected.push(error.message));
    await page.goto(`${server.url}/docs/`, { waitUntil: 'networkidle' });
    for (const name of ['hydrateCounter', 'replaceCounter']) {
      const island = page.locator(`[data-island="${name}"]`);
      await island.scrollIntoViewIfNeeded();
      await expect(async () => {
        await island.getByRole('button').click({ timeout: 200 }).catch(() => {});
        await expect(island).toBeEmpty({ timeout: 200 });
      }).toPass();
      expect(said.filter((it) => it.startsWith(`[hardkopy] The island ${name} is gone from the page`))).toHaveLength(1);
    }
    expect(collected).toEqual(['too many', 'too many']);
  } finally {
    await server.stop();
  }
});

/* tsc refuses this, but dev doesn't run tsc. */
test("a component that hydrates in an <Island> says in the console what to use", async ({ page }) => {
  const root = await siteWith([
    [
      'src/home.tsx', '      renderInBuild={renderWithReact(Counter)}\n      runInBrowser={hydrateCounter}\n    />',
      '      runInBrowser={hydrateCounter}\n    >\n      <Counter start={3} />\n    </Island>',
    ],
    ['src/home.tsx', '    <FunctionRenderedIsland\n', '    <Island\n'],
  ]);
  const server = await startDev(root);
  try {
    const said = page.waitForEvent('console', { predicate: (it) => it.text().includes('React found') });
    await page.goto(`${server.url}/`, { waitUntil: 'networkidle' });
    await page.locator('[data-island="hydrateCounter"] button').click();
    expect((await said).text()).toContain('<FunctionRenderedIsland renderInBuild={renderWithReact(Counter)} … />');
  } finally {
    await server.stop();
  }
});

test.describe('the build', () => {
  let site: string;

  test.beforeAll(async () => {
    const root = await siteWith([]);
    await buildSite(root, { canonicalBase });
    site = join(root, 'out', 'site');
  });

  const scripts = async (): Promise<string[]> =>
    (await readdir(join(site, 'assets'))).filter((name) => name.endsWith('.js'));

  /* A page that's linked to has a lot in it that no reader of this one needs. */
  test('no script has a page in it, and one that links to a page has its address', async () => {
    const all = await Promise.all((await scripts()).map((name) => readFile(join(site, 'assets', name), 'utf8')));
    expect(all.filter((script) => script.includes('/docs/other'))).not.toEqual([]);
    expect(all.filter((script) => script.includes('a text that only the other page has'))).toEqual([]);
  });

  test("a page without an island has no script, and its own stylesheet after the site's", async () => {
    const html = await readFile(join(site, 'other.html'), 'utf8');
    expect(html).not.toContain('<script');
    expect([...html.matchAll(/rel="stylesheet" href="\/docs\/assets\/(\w+)-/g)].map((m) => m[1])).toEqual(['site', 'other', 'load']);
    expect(await readFile(join(site, 'index.html'), 'utf8')).not.toMatch(/rel="stylesheet" href="\/docs\/assets\/other-/);
  });

  test('every script is one that a page or another script asks for', async () => {
    const files = await readdir(site, { recursive: true });
    const texts = await Promise.all(files.filter((f) => /\.(html|js)$/.test(f)).map((f) => readFile(join(site, f), 'utf8')));
    const unused = (await scripts()).filter((name) => !texts.some((text) => text.includes(name)));
    expect(unused).toEqual([]);
  });
});

/* On both kinds of site, because Vite doesn't treat a page's scripts in the same way on one
   that's in a folder of its domain. */
const built = async (root: string, base?: string): Promise<FixtureServer> => {
  await buildSite(root, base === undefined ? {} : { canonicalBase: base });
  return startPreview(root, base);
};
for (const [name, prefix, start] of [
  ['a built page', '', (root: string) => built(root)],
  ['a built page of a site with a prefix', '/docs', (root: string) => built(root, canonicalBase)],
  ['a page in dev', '', (root: string) => startDev(root)],
  ['a page in dev of a site with a prefix', '/docs', (root: string) => startDev(root, canonicalBase)],
] as const) {
  test.describe(name, () => {
    let server: FixtureServer;

    test.beforeAll(async () => {
      server = await start(await siteWith([]));
    });

    test.afterAll(async () => {
      await server.stop();
    });

    /** Opens the page, once whatever it needs at first is there. Returns what the console says. */
    const open = async (page: Page): Promise<string[]> => {
      const errors: string[] = [];
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
      });
      await page.goto(`${server.url}${prefix}/`, { waitUntil: 'networkidle' });
      return errors;
    };

    test('has an island that loads code, a stylesheet and data, and links to a page', async ({ page }) => {
      await open(page);
      const shown = page.locator('.loaded');
      await expect(shown).toHaveText(`<"'&> | late | from public/ | ${prefix}/other`);
      await expect(shown).toHaveCSS('color', 'rgb(0, 0, 3)');
      await expect(shown).toHaveCSS('font-size', '33px');
    });

    test("starts the others if an island's function fails, and says which one it was", async ({ page }) => {
      const errors = await open(page);
      await expect(page.locator('.loaded')).toBeVisible();
      const failed = errors.filter((it) => it.startsWith('[hardkopy]')).map((it) => it.split('\n')[0]);
      expect(failed.sort()).toEqual([
        "[hardkopy] The island fail didn't start, because its function threw an error: Error: a mistake",
        "[hardkopy] The island failLater didn't start, because its function threw an error: Error: a later mistake",
      ]);
    });

    test('starts an island at an event of its own, and React finds the HTML that it expects', async ({ page }) => {
      const errors = await open(page);
      const button = page.locator('[data-island="hydrateCounter"] button');
      await button.click();
      // That click started the island, and React wasn't there yet.
      await expect(async () => {
        await button.click();
        await expect(button).toHaveText(/count: [4-9]/, { timeout: 200 });
      }).toPass();
      expect(errors.filter((it) => /hydrat|React found/i.test(it))).toEqual([]);
    });

    test('has the HTML of an island until the reader scrolls to it', async ({ page }) => {
      await open(page);
      const island = page.locator('[data-island="replaceCounter"]');
      await expect(island).toHaveText('seven');
      await page.waitForTimeout(300);
      await expect(island).toHaveText('seven');
      await island.scrollIntoViewIfNeeded();
      await expect(island.getByRole('button')).toHaveText('count: 7');
    });

    test('is whole without JavaScript', async ({ browser }) => {
      const context = await browser.newContext({ javaScriptEnabled: false });
      const page = await context.newPage();
      try {
        await page.goto(`${server.url}${prefix}/`);
        await expect(page.getByText('without JavaScript')).toBeVisible();
        await expect(page.locator('h1')).toHaveCSS('color', 'rgb(0, 0, 1)');
        await expect(page.getByRole('button')).toHaveText('count: 3');
        await page.getByRole('link', { name: 'other' }).click();
        await expect(page.locator('h1')).toHaveCSS('color', 'rgb(0, 0, 2)');
      } finally {
        await context.close();
      }
    });
  });
}

/* A proxy or a host can do this to a published site. What a script is and where it comes from
   are two things (design/rules.md). */
test('an island starts wherever the script of its starter comes from', async ({ page }) => {
  const root = await siteWith([]);
  const server = await built(root);
  try {
    await page.route(`${server.url}/`, async (route) => {
      const response = await route.fetch();
      const html = (await response.text()).replace(/(<script [^>]*src="[^"]+\.js)"/g, '$1?v=1"');
      expect(html).toContain('.js?v=1"');
      await route.fulfill({ response, body: html });
    });
    await page.goto(`${server.url}/`);
    await expect(page.locator('.loaded')).toContainText('late');
  } finally {
    await server.stop();
  }
});

/* What dev has for a browser goes out of date in ways that a build can't. */
test.describe('an edit in dev', () => {
  let root: string;
  let server: FixtureServer;

  const startWith = async (edits: readonly Edit[]): Promise<void> => {
    root = await siteWith(edits);
    server = await startDev(root, canonicalBase);
  };

  test.afterEach(async () => {
    await server.stop();
  });

  const edit = async (file: string, from: string, to: string): Promise<void> => {
    const source = await readFile(join(root, file), 'utf8');
    if (!source.includes(from)) throw new Error(`${file} doesn't have this in it: ${from}`);
    await writeFile(join(root, file), source.replace(from, () => to), 'utf8');
  };

  test('of a route reaches a script that links to the page', async ({ page }) => {
    await startWith([]);
    await page.goto(`${server.url}/docs/`);
    await expect(page.locator('.loaded')).toContainText('/docs/other');
    await edit('src/sitemap.tsx', "route: '/other'", "route: '/another'");
    await expect(page.locator('.loaded')).toContainText('/docs/another');
  });

  /* A browser that has been on the home page has asked Vite for this page's file. What imports
     it is a React component, which Vite swaps without a reload, and only on a page that has
     it. load.ts can't have the import here, because Vite reloads every page for that one. */
  test('of a page that a component links to shows on that page', async ({ page }) => {
    await startWith([
      ['src/load.ts', "import { src as other } from './other.tsx';\n", ''],
      ['src/load.ts', ', routeTo(other)]', ']'],
    ]);
    await page.goto(`${server.url}/docs/`);
    await page.locator('[data-island="replaceCounter"]').scrollIntoViewIfNeeded();
    await expect(page.locator('[data-island="replaceCounter"] button')).toBeVisible();
    await page.goto(`${server.url}/docs/other`);
    await edit('src/other.tsx', 'a text that only', 'an edited text that only');
    await expect(page.locator('h1')).toContainText('an edited text');
  });

  /* Vite then adds a query to the address of the starter's script. It only does that on a site
     without a prefix, so this one has none. */
  test("of a site's own starter leaves its islands working", async ({ page }) => {
    root = await siteWith([]);
    server = await startDev(root);
    await page.goto(`${server.url}/`, { waitUntil: 'networkidle' });
    await edit('src/site-starter.ts', '{ once: true }', '{ once: true, passive: true }');
    const button = page.locator('[data-island="hydrateCounter"] button');
    await expect(async () => {
      await page.goto(`${server.url}/`, { waitUntil: 'networkidle' });
      expect(await page.content()).toMatch(/site-starter\.ts\?t=\d+/);
    }).toPass();
    await expect(async () => {
      await button.click();
      await expect(button).toHaveText(/count: [4-9]/, { timeout: 200 });
    }).toPass({ timeout: 5000 });
  });

  test('of a stylesheet or a function shows without asking for the page again', async ({ page }) => {
    await startWith([]);
    await page.goto(`${server.url}/docs/`);
    await expect(page.locator('.loaded')).toBeVisible();
    await edit('src/site.css', 'rgb(0, 0, 1)', 'rgb(9, 9, 9)');
    await expect(page.locator('h1')).toHaveCSS('color', 'rgb(9, 9, 9)');
    await edit('src/load.ts', "join(' | ')", "join(' + ')");
    await expect(page.locator('.loaded')).toContainText('+ late +');
  });
});
