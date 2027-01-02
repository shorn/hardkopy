/* What the source-model (internal/source/source-model.ts) knows about the files of a site. It's asked
   for here directly, because nothing that a build publishes shows all of it. */
import { mkdir, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { expect, test } from '@playwright/test';
import { compile } from '#hardkopy/internal/build/compile.ts';
import { createHost, loadSitemap } from '#hardkopy/internal/build/host.ts';
import { PageAddresses } from '#hardkopy/internal/site/page-address.ts';
import { hardkopyPlugins } from '#hardkopy/internal/build/plugin.ts';
import { ImportedFiles } from '#hardkopy/internal/source/imported-file.ts';
import { makeSourceModel, type SourceFile } from '#hardkopy/internal/source/source-model.ts';
import { prepareSite, storeOf, workingCopy, type SiteFacts } from './fixture.ts';

/** The files of a fixture's source-model. `scripts` are compiled first, as a build does it. */
async function filesOf(fixture: string, scripts: readonly string[] = [], factsOf?: (root: string) => SiteFacts) {
  const root = await workingCopy(fixture);
  await prepareSite(root, factsOf?.(root));
  const imported = new ImportedFiles();
  const plugins = hardkopyPlugins(root, '', imported, new PageAddresses());
  const host = await createHost(root, '', 'silent', plugins);
  try {
    const sitemap = await loadSitemap(host, 'src/sitemap.tsx');
    const inputs = scripts.map((script) => resolve(root, script));
    const { references } = await compile(root, resolve(root, 'out', 'compiled'), inputs, '', plugins);
    const { files } = await makeSourceModel(host, 'src/sitemap.tsx', sitemap, imported, references);
    return (path: string): Omit<SourceFile, 'path' | 'markdown'> | undefined => {
      const file = files.get(path);
      return file && { refersTo: file.refersTo, referredToBy: file.referredToBy, outcome: file.outcome };
    };
  } finally {
    await host.close();
  }
}

test('an image that markdown shows is published, and the markdown is made into the page', async () => {
  const file = await filesOf('prose', [], (root) => ({ assetStore: storeOf(root) }));
  expect(file('src/prose.md')).toMatchObject({ referredToBy: ['src/article.tsx'], outcome: 'makes-something-else' });
  for (const path of ['src/diagram.png', 'out/asset-root/shot.gif']) {
    expect(file(path), path).toEqual({ refersTo: [], referredToBy: ['src/prose.md'], outcome: 'published-as-is' });
  }
});

test('a file that only a stylesheet refers to is in it', async () => {
  const file = await filesOf('store-font', [], (root) => ({ assetStore: storeOf(root) }));
  expect(file('src/chrome.css')).toMatchObject({ referredToBy: ['src/sitemap.tsx'], outcome: 'makes-something-else' });
  expect(file('out/asset-root/font/present.woff2')).toMatchObject({ referredToBy: ['src/chrome.css'], outcome: 'published-as-is' });
});

test('a public-file is in it if something refers to it', async () => {
  const file = await filesOf('browser-code');
  expect(file('public/word.json')).toMatchObject({ referredToBy: ['src/word.ts'], outcome: 'published-as-is' });
  expect(file('public/cup.svg')).toBeUndefined();
});

test('what an island only downloads later is in it once the scripts are compiled', async () => {
  const before = await filesOf('browser-code');
  expect(before('src/later.ts')).toMatchObject({ refersTo: [], referredToBy: ['src/load.ts'] });
  expect(before('src/later.css')).toBeUndefined();

  const after = await filesOf('browser-code', ['src/load.ts']);
  expect(after('src/later.ts')).toMatchObject({ refersTo: ['src/later.css'] });
  expect(after('src/later.css')).toMatchObject({ referredToBy: ['src/later.ts'], outcome: 'makes-something-else' });
});

/* npm puts a link to a package in node_modules if the site's package.json says so, and Vite then
   gives the real path of the package's files. */
test('no file of a package or of Hardkopy is in it, and no module that is not a file', async () => {
  const root = await workingCopy('browser-code');
  const linked = join(root, '..', 'linked-package');
  await rm(linked, { recursive: true, force: true });
  await mkdir(linked, { recursive: true });
  await mkdir(join(root, 'node_modules'), { recursive: true });
  await writeFile(join(linked, 'package.json'), '{ "name": "acme", "type": "module", "main": "main.js" }', 'utf8');
  await writeFile(join(linked, 'main.js'), "import film from './film.webm';\nexport default film;\n", 'utf8');
  await writeFile(join(linked, 'film.webm'), 'x', 'utf8');
  await symlink(linked, join(root, 'node_modules', 'acme'), 'junction');
  await writeFile(
    join(root, 'vite.config.ts'),
    `const hello = { name: 'hello', resolveId: (id) => (id.endsWith('virtual:hello') ? id : null), load: (id) => (id.endsWith('virtual:hello') ? 'export default 1' : null) };
export default { plugins: [hello], ssr: { noExternal: ['acme'] } };\n`,
    'utf8',
  );
  const page = join(root, 'src', 'other.tsx');
  await writeFile(page, `import 'acme';\nimport 'virtual:hello';\nimport '/virtual:hello';\n${await readFile(page, 'utf8')}`, 'utf8');
  await prepareSite(root);
  const imported = new ImportedFiles();
  const host = await createHost(root, '', 'silent', hardkopyPlugins(root, '', imported, new PageAddresses()));
  try {
    const sitemap = await loadSitemap(host, 'src/sitemap.tsx');
    const { files } = await makeSourceModel(host, 'src/sitemap.tsx', sitemap, imported);
    expect([...files.keys()].filter((path) => !/^(?:src|public)\//.test(path))).toEqual([]);
  } finally {
    await host.close();
  }
});
