/* What happens to a file goes by its kind (internal/source/file-kind.ts). The site says what to
   do with one that Hardkopy doesn't know, or the build stops. Contract family, and the last part
   is dev (doc/code/testing.md). */
import { access, mkdir, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { expect, test } from '@playwright/test';
import { filesInStylesheet } from '#hardkopy/internal/check/check-stylesheet.ts';
import { checkTypes } from '#hardkopy/internal/build/check-types.ts';
import { buildSite, editSitemap, prepareSite, storeOf, workingCopy } from './fixture.ts';
import { startDev } from './server.ts';

/** A site whose home page shows `src/links.md` and then `page`, with some files of its own. */
async function siteWith(page: string, imports: readonly string[], files: Readonly<Record<string, string>> = {}): Promise<string> {
  const root = await workingCopy('shared-folder');
  await add(root, { 'src/links.md': 'No links.\n', ...files });
  await editSitemap(root, "import links from './links.md';", ["import links from './links.md';", ...imports].join('\n'));
  await editSitemap(root, '<TypedLink />', page);
  return root;
}

async function add(root: string, files: Readonly<Record<string, string>>): Promise<void> {
  for (const [path, text] of Object.entries(files)) {
    await mkdir(dirname(join(root, path)), { recursive: true });
    await writeFile(join(root, path), text, 'utf8');
  }
}

const refusalOf = (built: Promise<void>): Promise<string> => built.then(() => 'it was built', (err: Error) => err.message);
const homeOf = (root: string): Promise<string> => readFile(join(root, 'out', 'site', 'index.html'), 'utf8');
const published = (root: string, folder: string): Promise<string[]> => readdir(join(root, 'out', 'site', 'assets', folder)).catch(() => []);

const importPublish = "import { publishAsIs } from '#hardkopy/build-library/publish-as-is.ts';";
const plan = { 'src/plan.dwg': 'a \u00e9 drawing' };

test.describe('a file of an unknown kind stops the build, whatever uses it', () => {
  const toVite = 'If a Vite plugin should make something of a';
  for (const [what, page, imports, files, refusal] of [
    [
      'code', '<p>{JSON.stringify(plan)}</p>', ["import plan from './plan.dwg';"], plan,
      [
        '  src/plan.dwg, used by src/sitemap.tsx',
        '      To publish it, write this in src/sitemap.tsx, and use what publishAsIs() gives you as the address:',
        "        import { publishAsIs } from 'hardkopy/build-library/publish-as-is';",
        '        const planUrl = publishAsIs(plan);',
        '      Or move it to public/plan.dwg. Everything in public/ is published under its own name.',
        `      ${toVite} .dwg file, add it to vite.config.ts.`,
      ],
    ],
    [
      'code that asks for its address', '<p>{clip}</p>', ["import clip from './2 clip.webm?url';"], { 'src/2 clip.webm': 'x' },
      [
        '  src/2 clip.webm, used by src/sitemap.tsx',
        '      To publish it, write this in src/sitemap.tsx, and use what publishAsIs() gives you as the address:',
        "        import { publishAsIs } from 'hardkopy/build-library/publish-as-is';",
        "        import clipWebm from './2 clip.webm';",
        '        const clipWebmUrl = publishAsIs(clipWebm);',
        '      Or move it to public/2-clip.webm. Everything in public/ is published under its own name.',
        `      ${toVite} .webm file, add it to vite.config.ts.`,
      ],
    ],
    [
      'an image in markdown', '', [], { 'src/links.md': '![a scan](./scan.tiff)\n', 'src/scan.tiff': 'x' },
      [
        '  src/scan.tiff, used by src/links.md',
        '      To publish it, add this to src/sitemap.tsx:',
        "        import { publishAsIs } from 'hardkopy/build-library/publish-as-is';",
        "        import scanTiff from './scan.tiff';",
        '        publishAsIs(scanTiff);',
        '      Or move it to public/scan.tiff. Everything in public/ is published under its own name.',
        `      ${toVite} .tiff file, add it to vite.config.ts.`,
      ],
    ],
    [
      'a stylesheet', '', ["import chrome from './chrome.css';"],
      { 'src/chrome.css': "@import './part.css';\n", 'src/part.css': 'body { cursor: url(./hand.cur), auto; }\n', 'src/hand.cur': 'x' },
      [
        '  src/hand.cur, used by src/part.css',
        '      To publish it, move it to public/hand.cur, and write url(/hand.cur) in the stylesheet.',
        `      ${toVite} .cur file, add it to vite.config.ts.`,
      ],
    ],
  ] as [string, string, string[], Record<string, string>, string[]][]) {
    test(what, async () => {
      const root = await siteWith(page, imports, files);
      expect((await refusalOf(buildSite(root))).split('\n')).toEqual([
        "[load-sitemap] the site uses a file of a kind that Hardkopy doesn't know, so it can't tell whether to publish it:",
        ...refusal,
      ]);
    });
  }

  /* These are all in code that only a browser gets, so nothing finds them before the scripts are
     compiled. */
  for (const [what, later, files, used] of [
    ['code that is downloaded later', "import film from './film.webm';\nexport const later = film;", {}, 'src/later.ts'],
    ['a URL in code that is downloaded later', "export const later = new URL('./film.webm', import.meta.url).href;", {}, 'src/later.ts'],
    [
      'the code of a worker', "export const later = new Worker(new URL('./worker.ts', import.meta.url));",
      { 'src/worker.ts': "postMessage(new URL('./film.webm', import.meta.url).href);" }, 'src/worker.ts',
    ],
    ['a stylesheet with an image-set()', "import './film.css';\nexport const later = '';", { 'src/film.css': 'p { background: image-set("film.webm" 1x); }' }, 'src/film.css'],
    [
      'a stylesheet that a class comes from', "import './film.module.css';\nexport const later = '';",
      { 'src/film.module.css': '.a { composes: b from "./base.module.css"; }', 'src/base.module.css': '.b { background: url(film.webm); }' }, 'src/base.module.css',
    ],
  ] as [string, string, Record<string, string>, string][]) {
    test(what, async () => {
      const root = await workingCopy('browser-code');
      await add(root, { ...files, 'src/later.ts': later, 'src/film.webm': 'x'.repeat(5000) });
      const refusal = await refusalOf(buildSite(root, { canonicalBase: 'https://site.example/docs' }));
      expect(refusal).toContain("[browser-compile] the site uses a file of a kind that Hardkopy doesn't know");
      expect(refusal).toContain(`\n  src/film.webm, used by ${used}\n`);
    });
  }

  /* A browser's code can't publish a file, so the lines are for the page. */
  test('the message for an island has lines that work', async () => {
    const root = await workingCopy('browser-code');
    await add(root, { 'src/later.ts': "import film from './film.webm';\nexport const later = film;", 'src/film.webm': 'x' });
    const refusal = await refusalOf(buildSite(root, { canonicalBase: 'https://site.example/docs' }));
    expect(refusal.split('\n').slice(1)).toEqual([
      '  src/film.webm, used by src/later.ts',
      '      src/later.ts runs in the browser, and only code that runs in the build can publish a file. To publish it, take it out of there,',
      '      write this in src/home.tsx, and give the island the address as a prop:',
      "        import { publishAsIs } from 'hardkopy/build-library/publish-as-is';",
      "        import filmWebm from './film.webm';",
      '        const filmWebmUrl = publishAsIs(filmWebm);',
      '      Or move it to public/film.webm. Everything in public/ is published under its own name.',
      '      If a Vite plugin should make something of a .webm file, add it to vite.config.ts.',
    ]);
  });

  test('the lines for several files work together, whatever the files are called', async () => {
    const root = await siteWith('<p>{[a, b, c, String(planDwg)]}</p>', [
      "import a from './.draft/plan.dwg?url';", "import b from './plan.zip?url';", "import c from './bob\\'s plan.dwg?url';", 'const planDwg = 1;',
    ], { 'src/.draft/plan.dwg': 'x', 'src/plan.zip': 'x', "src/bob's plan.dwg": 'x' });
    const refusal = await refusalOf(buildSite(root));
    expect(refusal.split('\n').slice(1, -2)).toEqual([
      '  src/.draft/plan.dwg, used by src/sitemap.tsx',
      '  src/plan.zip, used by src/sitemap.tsx',
      "  src/bob's plan.dwg, used by src/sitemap.tsx",
      '      To publish them, write this in src/sitemap.tsx, and use what publishAsIs() gives you as the address:',
      "        import { publishAsIs } from 'hardkopy/build-library/publish-as-is';",
      "        import planDwg2 from './.draft/plan.dwg';",
      "        import planZip from './plan.zip';",
      '        import bobSPlanDwg from "./bob\'s plan.dwg";',
      '        const planDwg2Url = publishAsIs(planDwg2);',
      '        const planZipUrl = publishAsIs(planZip);',
      '        const bobSPlanDwgUrl = publishAsIs(bobSPlanDwg);',
    ]);
  });

  /* Vite packs a small file into the script or stylesheet, and doesn't write one. */
  for (const [what, files] of [
    ['a worker imports', { 'src/later.ts': "export const later = new Worker(new URL('./worker.ts', import.meta.url));", 'src/worker.ts': "import film from './film.webm';\npostMessage(film);" }],
    ['a comment hides in a stylesheet', { 'src/later.ts': "import './film.css';\nexport const later = '';", 'src/film.css': 'p { content: "/*"; cursor: url(./film.webm), auto; /* a */ }' }],
    ['a PostCSS plugin refers to', {
      'src/later.ts': "import './film.css';\nexport const later = '';", 'src/film.css': 'p { color: red; }',
      'vite.config.ts': "export default { css: { postcss: { plugins: [{ postcssPlugin: 'film', Once: (root) => root.walkDecls('color', (it) => it.cloneAfter({ prop: 'cursor', value: 'url(./film.webm), auto' })) }] } } };\n",
    }],
  ] as [string, Record<string, string>][]) {
    test(`a small one that ${what}`, async () => {
      const root = await workingCopy('browser-code');
      await add(root, { ...files, 'src/film.webm': 'x' });
      expect(await refusalOf(buildSite(root, { canonicalBase: 'https://site.example/docs' }))).toMatch(/\[browser-compile\] the site uses a file of a kind .*\n {2}src\/film\.webm/);
    });
  }

  test('but not one in public/, or one that nothing uses', async () => {
    const root = await siteWith('<a href={plan}>plan</a>', ["import plan from './../public/plan.dwg';"], {
      'public/plan.dwg': 'x',
      'src/notes.docx': 'x',
    });
    await buildSite(root);
    expect(await homeOf(root)).toContain('<a href="/plan.dwg">plan</a>');
  });

  /* Each of these is a file that a plugin makes something of, or that Vite does by itself. */
  for (const [what, later, files, plugin] of [
    [
      'a component with a style of its own', "export const later = import('./box.sfc');", { 'src/box.sfc': '<style>' },
      `resolveId: (id) => (id.includes('?sfc') ? id : null),
       load: (id) => (id.includes('?sfc') ? '.box { color: red; background: url(data:image/png;base64,${'A'.repeat(6000)}) }' : null),
       transform: (code, id) => (id.endsWith('.sfc') ? { code: 'import ' + JSON.stringify(id + '?sfc&type=style&lang.css') + '; export default 1', map: null } : null)`,
    ],
    [
      'a file that a plugin publishes', "import later from './box.glb';\nexport { later };", { 'src/box.glb': 'x' },
      "load(id) { return id.endsWith('.glb') ? 'export default import.meta.ROLLUP_FILE_URL_' + this.emitFile({ type: 'asset', name: 'box.glb', originalFileName: 'src/box.glb', source: 'x' }) : null; }",
    ],
    ['a file of a kind that Vite publishes', "import later from './note.txt';\nexport { later };", { 'src/note.txt': 'x' }, "transform: (code, id) => (id.endsWith('.txt') ? { code: 'export default \"TEXT\"', map: null } : null)"],
    ['a file with a query', "import later from './talk.vtt?cues';\nexport { later };", { 'src/talk.vtt': 'x' }, "enforce: 'pre', load: (id) => (id.endsWith('.vtt?cues') ? 'export default 1' : null)"],
    ['WebAssembly', "import later from './add.wasm?init';\nexport { later };", { 'src/add.wasm': 'x'.repeat(6000) }, ''],
    ['a stylesheet with a word of ours in it', "import './a.css';\nexport const later = '';", { 'src/a.css': '/* import.meta.url, publishAsIs() */ .a { color: red }' }, ''],
    ['the text of a stylesheet', "import later from './a.css?raw';\nexport { later };", { 'src/a.css': '.a { cursor: url(./hand.cur) }', 'src/hand.cur': 'x' }, ''],
  ] as [string, string, Record<string, string>, string][]) {
    test(`and not ${what}`, async () => {
      const root = await workingCopy('browser-code');
      const config = `export default { plugins: [{ name: 'of-the-site', ${plugin} }] };\n`;
      await add(root, { ...files, 'src/later.ts': later, 'vite.config.ts': config });
      await buildSite(root, { canonicalBase: 'https://site.example/docs' });
    });
  }

  test('an image-set() that never closes does not hang it', () => {
    const css = `.a { background-image: image-set("/cup.svg" 1x, "/cup.svg" 2x; }\n${'.b { color: var(--color-0); }\n'.repeat(2000)}`;
    expect(filesInStylesheet('a.css', css)).toEqual(['/cup.svg', '/cup.svg']);
    const long = `.a { background: image-set("data:image/png;base64,${'A'.repeat(200_000)}" 1x, url("./b.png") 2x, "./c.avif" type("image/avif")) }`;
    expect(filesInStylesheet('a.css', long).slice(-1)).toEqual(['./c.avif']);
  });

  test('and not if the site only wants what is in it', async () => {
    const root = await siteWith('<p>{text}</p>', ["import text from './plan.dwg?raw';"], plan);
    await buildSite(root);
    expect(await homeOf(root)).toContain('<p>a \u00e9 drawing</p>');
  });

  for (const [hook, code] of [
    ['transform', "transform: (code, id) => (id.endsWith('.dwg') ? { code: `export default ${JSON.stringify(code.toUpperCase())}`, map: null } : null)"],
    ['load', "load: (id) => (id.endsWith('.dwg') ? { code: 'export default \"A \u00c9 DRAWING\"', moduleType: 'js' } : null)"],
  ] as const) {
    test(`and not if a plugin of the site's makes something of it in ${hook}()`, async () => {
      const root = await siteWith('<p>{text}</p>', ["import text from './plan.dwg';"], plan);
      const config = join(root, 'vite.config.ts');
      await writeFile(config, (await readFile(config, 'utf8')).replace('plugins: [', `plugins: [{ name: 'dwg', ${code} }, `), 'utf8');
      await buildSite(root);
      expect(await homeOf(root)).toContain('<p>A \u00c9 DRAWING</p>');
    });
  }
});

test.describe('publishAsIs', () => {
  const planUrl = /\/assets\/file\/plan-[0-9a-f]{8}\.dwg/;
  const planImports = [importPublish, "import plan from './plan.dwg';"];

  test('publishes the file without changing it, and gives its address', async () => {
    const root = await siteWith('<a href={publishAsIs(plan)}>plan</a>', planImports, plan);
    await buildSite(root);
    const [name = ''] = await published(root, 'file');
    expect(await homeOf(root)).toContain(`<a href="/assets/file/${name}">plan</a>`);
    expect(await readFile(join(root, 'out', 'site', 'assets', 'file', name), 'utf8')).toBe(plan['src/plan.dwg']);
  });

  test('markdown on any page can then link to the file, and show it', async () => {
    const root = await siteWith('', [...planImports, "import scan from './scan.tiff';", 'publishAsIs(scan);', 'publishAsIs(plan);'], {
      ...plan,
      'src/scan.tiff': 'x',
      'src/links.md': '[plan](./plan.dwg#part) ![scan](./scan.tiff)\n',
      'src/guide/note.md': '[plan](../plan.dwg)\n',
    });
    await buildSite(root);
    expect(await homeOf(root)).toMatch(new RegExp(`<a href="${planUrl.source}#part">plan</a> <img src="/assets/file/scan-[0-9a-f]{8}\\.tiff" alt="scan"`));
    expect(await readFile(join(root, 'out', 'site', 'guide', 'why.html'), 'utf8')).toMatch(new RegExp(`<a href="${planUrl.source}">plan</a>`));
  });

  test('a link in markdown does not publish a file by itself, and the message has the code that does', async () => {
    const root = await siteWith('', [], { ...plan, 'src/guide/what.md': 'See [the plan](../plan.dwg).\n' });
    const refusal = await refusalOf(buildSite(root));
    expect(refusal.split('\n').slice(1)).toEqual([
      "  /guide/what: md link (../plan.dwg) in src/guide/what.md: src/plan.dwg isn't published, and a link in markdown doesn't publish a file by itself. Add this to src/guide/what.tsx:",
      "        import { publishAsIs } from 'hardkopy/build-library/publish-as-is';",
      "        import planDwg from '../plan.dwg';",
      '        publishAsIs(planDwg);',
      '      Or move the file to public/, and link to it there.',
      '      at src/guide/what.md:1',
    ]);
    // What it says works.
    const page = join(root, 'src', 'guide', 'what.tsx');
    const lines = refusal.split('\n').slice(2, 5).join('\n').replace("'hardkopy/build-library/publish-as-is'", "'#hardkopy/build-library/publish-as-is.ts'");
    await writeFile(page, `${lines}\n${await readFile(page, 'utf8')}`, 'utf8');
    await buildSite(root);
    expect(await readFile(join(root, 'out', 'site', 'guide', 'what.html'), 'utf8')).toMatch(planUrl);
  });

  test('two files with the same contents can both be linked to', async () => {
    const root = await siteWith('', [importPublish, "import a from './a/plan.dwg';", "import b from './b/plan.dwg';", 'publishAsIs(a);', 'publishAsIs(b);'], {
      'src/a/plan.dwg': 'x', 'src/b/plan.dwg': 'x', 'src/links.md': '[a](./a/plan.dwg) [b](./b/plan.dwg)\n',
    });
    await buildSite(root);
    expect((await homeOf(root)).match(new RegExp(`href="${planUrl.source}"`, 'g'))).toHaveLength(2);
  });

  test('a link to a file that a plugin makes something of says to publish a copy', async () => {
    const root = await siteWith('<p>{text}</p>', ["import text from './plan.dwg';"], { ...plan, 'src/links.md': '[plan](./plan.dwg)\n' });
    const config = join(root, 'vite.config.ts');
    const plugin = "{ name: 'dwg', transform: (code, id) => (id.endsWith('.dwg') ? { code: 'export default 1', map: null } : null) }";
    await writeFile(config, (await readFile(config, 'utf8')).replace('plugins: [', `plugins: [${plugin}, `), 'utf8');
    await expect(buildSite(root)).rejects.toThrow("src/plan.dwg isn't published, because the site makes something else of it — put a copy in public/, and link to that");
  });

  test('a file in the asset-store is used as if it were in src/', async () => {
    const root = await siteWith('<a href={publishAsIs(film)}>film</a>', [importPublish, "import film from './film.webm';"], {
      'store/film.webm': 'x',
      'src/links.md': '[film](./film.webm)\n',
    });
    await buildSite(root, { assetStore: storeOf(root) });
    expect(await published(root, 'file')).toHaveLength(1);
    expect((await homeOf(root)).match(/href="\/assets\/file\/film-[0-9a-f]{8}\.webm"/g)).toHaveLength(2);
  });

  test('browser code can not call it', async () => {
    const root = await workingCopy('browser-code');
    const load = join(root, 'src', 'word.ts');
    await writeFile(load, `${importPublish}\nexport default String(publishAsIs);\n`, 'utf8');
    await expect(buildSite(root, { canonicalBase: 'https://site.example/docs' })).rejects.toThrow(/src\/word\.ts runs in the browser, and it imports .*publish-as-is\.ts, which only works in the build/);
  });

  test('the editor refuses a misspelt name, and a file that is not passed to it', async () => {
    const root = await workingCopy('minimal');
    await add(root, { ...plan, 'src/doc.PDF': 'x', 'src/face.woff2': 'x', 'src/data.yaml': 'a: 1', 'src/type.d.ts': "declare module '*.yaml' {\n  const data: number;\n  export default data;\n}\n" });
    await writeFile(
      join(root, 'tsconfig.json'),
      JSON.stringify({
        extends: '../../../../tsconfig.json',
        compilerOptions: {
          noEmit: true, allowArbitraryExtensions: true, rootDirs: ['src', 'out/sidecar'],
          paths: { 'hardkopy/declaration/*': ['../../../declaration/*.ts'], 'hardkopy/build-library/*': ['../../../build-library/*.ts'] },
        },
        include: ['src/use.ts', 'src/type.d.ts'],
        exclude: [],
      }),
      'utf8',
    );
    await prepareSite(root);
    await expect(access(join(root, 'out', 'sidecar', 'data.d.yaml.ts'))).rejects.toThrow('ENOENT');
    const use = (code: string): Promise<void> =>
      writeFile(join(root, 'src', 'use.ts'), `import { publishAsIs } from 'hardkopy/build-library/publish-as-is';\n${code}\n`, 'utf8');

    await use(
      "import data from './data.yaml';\nimport doc from './doc.PDF';\nimport face from './face.woff2';\nimport plan from './plan.dwg';\n" +
        'export const all: string[] = [publishAsIs(plan), publishAsIs(doc), face, String(data + 1)];',
    );
    checkTypes(root);
    await use("import plan from './plam.dwg';\nexport const all: string[] = [publishAsIs(plan)];");
    expect(() => checkTypes(root)).toThrow(/src\/use\.ts\(2,\d+\): error TS\d+: .*'\.\/plam\.dwg'/);
    await use("import plan from './plan.dwg';\nexport const all: string[] = [publishAsIs(plan), plan];");
    expect(() => checkTypes(root)).toThrow(/src\/use\.ts\(3,\d+\): error TS\d+: Type 'ImportedFile' is not assignable to type 'string'/);
  });
});

test.describe('the type of a file', () => {
  const sidecars = (root: string): Promise<string[]> => readdir(join(root, 'out', 'sidecar')).then((all) => all.filter((it) => it.includes('.d.')));
  const declared = (ending: string): string => `declare module '*${ending}' {\n  const data: { a: number };\n  export default data;\n}\n`;

  for (const [where, files] of [
    ['in src/', { 'src/type.d.ts': declared('.yaml') + declared('.avif') }],
    ['in a folder beside it', { 'types/yaml.d.ts': declared('.yaml') + declared('.avif') }],
    ['by a longer ending', { 'src/type.d.ts': declared('.data.yaml') + declared('.avif') }],
    ['in a package', {
      'src/env.d.ts': '/// <reference types="yaml-plugin/modules" />\n/// <reference types="vite/client" />\n',
      'node_modules/yaml-plugin/package.json': '{ "name": "yaml-plugin", "exports": { "./modules": { "types": "./all.d.ts" } } }',
      'node_modules/yaml-plugin/all.d.ts': '/// <reference path="./one.d.ts" />\n',
      'node_modules/yaml-plugin/one.d.ts': declared('.yaml') + declared('.avif'),
    }],
  ] as [string, Record<string, string>][]) {
    test(`is the site's own, if it's declared ${where}`, async () => {
      const root = await workingCopy('minimal');
      await add(root, { ...files, 'src/one.data.yaml': 'a: 1', 'src/cup.avif': 'x', 'src/film.webm': 'x', 'src/cup.webp': 'x' });
      await prepareSite(root);
      expect(await sidecars(root)).toEqual(['cup.d.webp.ts', 'film.d.webm.ts']);
    });
  }

  test('is still there after the ending changes from .JPG to .jpg', async () => {
    const root = await workingCopy('minimal');
    await add(root, { 'src/photo.JPG': 'x' });
    await prepareSite(root);
    expect(await sidecars(root)).toEqual(['photo.d.JPG.ts']);
    await rename(join(root, 'src', 'photo.JPG'), join(root, 'src', 'photo.jpg'));
    await prepareSite(root);
    expect(await sidecars(root)).toEqual(['photo.d.jpg.ts']);
  });
});

test.describe('images and fonts', () => {
  for (const name of ['cup.webp', 'cup.jpeg', 'cup.avif', 'CUP.JPG', 'cup.Png']) {
    test(`${name} works on a page, in markdown and in a stylesheet`, async () => {
      const root = await siteWith('<img src={cup} alt="" />', [`import cup from './${name}';`, "import chrome from './chrome.css';"], {
        [`src/${name}`]: 'x'.repeat(5000),
        'src/links.md': `![cup](./${name})\n`,
        'src/chrome.css': `body { background: url(./${name}); }\n`,
      });
      await editSitemap(root, '  notFound,', '  notFound,\n  stylesheets: [chrome],');
      await buildSite(root);
      const [file = ''] = await published(root, 'image');
      expect(file).toMatch(/^cup-[0-9a-f]{8}\.(?:webp|jpeg|avif|jpg|png)$/i);
      expect((await homeOf(root)).split(`src="/assets/image/${file}"`)).toHaveLength(3);
    });
  }

  test('a small one is packed into the page with the right type', async () => {
    const root = await siteWith('<img src={cup} alt="" />', ["import cup from './CUP.JPEG';"], { 'src/CUP.JPEG': 'x' });
    await buildSite(root);
    expect(await homeOf(root)).toContain('<img src="data:image/jpeg;base64,eA=="');
  });

  test('a font that a page imports is published', async () => {
    const root = await siteWith('<link rel="preload" as="font" href={face} />', ["import face from './face.woff2';"], { 'src/face.woff2': 'x' });
    await buildSite(root);
    expect(await homeOf(root)).toMatch(/href="\/assets\/file\/face-[0-9a-f]{8}\.woff2"/);
    expect(await published(root, 'file')).toHaveLength(1);
  });
});

/* Vite doesn't know that the sitemap imports a page if the sitemap works out its name. */
test.describe('a page that is loaded by a name that the sitemap works out', () => {
  const byName = "const { default: _, ...why } = { default: 0, ...(await import(new URL('./guide/why.tsx', import.meta.url).href)) } as typeof import('./guide/why.tsx') & { default: unknown };";
  const siteWithName = async (): Promise<string> => {
    const root = await workingCopy('shared-folder');
    const sitemap = join(root, 'src', 'sitemap.tsx');
    const code = await readFile(sitemap, 'utf8');
    await writeFile(sitemap, code.replace(/import \* as why from '\.\/guide\/why\.tsx';/, byName), 'utf8');
    expect(await readFile(sitemap, 'utf8')).toContain('new URL(');
    return root;
  };

  test('is a page if something that it imports also imports it', async () => {
    const root = await siteWithName();
    const why = join(root, 'src', 'guide', 'why.tsx');
    await writeFile(why, `import { crumb } from './crumb.ts';\nexport const title = 'Why';\nexport const shown = () => crumb();\n${await readFile(why, 'utf8')}`, 'utf8');
    await add(root, { 'src/guide/crumb.ts': "import { title } from './why.tsx';\nexport const crumb = () => title;\n", 'src/links.md': '[why](./guide/why.md)\n' });
    await buildSite(root);
    expect(await homeOf(root)).toContain('<a href="/guide/why">why</a>');
  });

  test('is still one in dev once another page has stopped importing it', async () => {
    const root = await siteWithName();
    const what = join(root, 'src', 'guide', 'what.tsx');
    const code = await readFile(what, 'utf8');
    await writeFile(what, `import { src as other } from './why.tsx';\nexport const address = () => other.url;\n${code}`, 'utf8');
    await add(root, { 'src/links.md': '[why](./guide/why.md)\n' });
    const server = await startDev(root);
    const home = async (): Promise<string> => (await fetch(`${server.url}/`)).text();
    try {
      expect(await home()).toContain('<a href="/guide/why">why</a>');
      await writeFile(what, `${code}\n// Nothing of the other page any more.\n`, 'utf8');
      await new Promise((r) => setTimeout(r, 500));
      for (let i = 0; i < 3; i += 1) expect(await home()).toContain('<a href="/guide/why">why</a>');
    } finally {
      await server.stop();
    }
  });
});

test('dev gives a file that was edited one address, in code and in markdown', async () => {
  const root = await siteWith('<i>{publishAsIs(plan)}</i>', [importPublish, "import plan from './plan.dwg';"], { ...plan, 'src/links.md': '[plan](./plan.dwg)\n' });
  const server = await startDev(root);
  const addresses = async (): Promise<string[]> => [...(await (await fetch(`${server.url}/`)).text()).matchAll(/\/assets\/file\/plan-[0-9a-f]{8}\.dwg/g)].map(([it]) => it);
  try {
    const [first = '', ...others] = await addresses();
    expect(others).toEqual([first]);
    await writeFile(join(root, 'src', 'plan.dwg'), 'another drawing', 'utf8');
    await expect.poll(addresses).not.toContain(first);
    expect(new Set(await addresses()).size).toBe(1);
  } finally {
    await server.stop();
  }
});

test('dev refuses an unknown kind too, and forgets the file once the site has stopped using it', async () => {
  const root = await siteWith('<p>{String(plan)}</p>', ["import plan from './plan.dwg';"], plan);
  const server = await startDev(root);
  const settle = (): Promise<void> => new Promise((r) => setTimeout(r, 300));
  const home = async (): Promise<string> => (await fetch(`${server.url}/`)).text();
  try {
    expect(await home()).toContain("the site uses a file of a kind that Hardkopy doesn't know");

    await editSitemap(root, 'String(plan)', 'publishAsIs(plan)');
    await editSitemap(root, "import plan from './plan.dwg';", `${importPublish}\nimport plan from './plan.dwg';`);
    await settle();
    await expect.poll(home).toMatch(/<p>\/assets\/file\/plan-[0-9a-f]{8}\.dwg<\/p>/);
    const address = /\/assets\/file\/plan-[0-9a-f]{8}\.dwg/.exec(await home())?.[0] ?? '';
    expect(await (await fetch(server.url + address)).text()).toBe(plan['src/plan.dwg']);

    await editSitemap(root, 'publishAsIs(plan)', "''");
    await settle();
    await expect.poll(home).toContain("the site uses a file of a kind that Hardkopy doesn't know");

    await editSitemap(root, "import plan from './plan.dwg';", '');
    await rm(join(root, 'src', 'plan.dwg'));
    await settle();
    await expect.poll(home).toContain('<p></p>');
  } finally {
    await server.stop();
  }
});
