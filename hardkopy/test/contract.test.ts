/* Both directions of the build contract, each visible from the build alone —
   no server, no browser (doc/code/testing.md):
   - refusals: one fixture per enforcement claim in design/rules.md, each a
     site with exactly one deliberate defect. The message is half of every
     assertion — an error that fires with the wrong message costs the reader
     the same as no error at all (doc/code/codebase-shared-model.md on guards
     as documentation)
   - rendering claims: fixtures that must build clean, read off the emitted
     html and the other files the verbs write */
import { execFile } from 'node:child_process';
import {
  access,
  chmod,
  lstat,
  mkdir,
  readdir,
  readFile,
  rm,
  stat,
  symlink,
  unlink,
  writeFile,
} from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { expect, test } from '@playwright/test';
import type { Pack } from '#hardkopy/declaration/pack.ts';
import { bundlePacks } from '#hardkopy/internal/bundle.ts';
import { packEntry, type PackEntry } from '#hardkopy/internal/entries.ts';
import { preview } from '#hardkopy/tooling/preview.ts';
import { buildFixture, buildSite, fixtureRoot, prepareSite, storeOf, workingCopy } from './fixture.ts';

/* The positive control. Without it every refusal below could be passing
   because nothing builds at all. It sets no highlight policy, so it also
   shows that a site without one builds. */
test('the minimal site builds clean', async () => {
  const root = await buildFixture('minimal');
  const html = await readFile(join(root, 'out', 'site', 'index.html'), 'utf8');
  expect(html).toContain('<h1>minimal</h1>');
});

test('a dangling css url() fails the build', async () => {
  await expect(buildFixture('dangling-css-url')).rejects.toThrow(
    /dangling css url\(\) refs[\s\S]*url\(\.\/absent\.woff2\)/,
  );
});

test("a pack that isn't its file's default export fails the build", async () => {
  await expect(buildFixture('two-packs-in-one-file')).rejects.toThrow(
    /a pack in src\/pack\.ts is not that file's default export — a pack has a file to itself/,
  );
});

/* The whole way there, because the import to change can be anywhere on it. */
test.describe('an island that leads to build-only code fails the build, naming the way there', () => {
  const refusal = (...ways: string[]): string =>
    'an island leads to code that only works while the site is being built — ' +
    'use it in the page, and give the island the result as a prop. ' +
    "If the island doesn't use it, give what it does use a file of its own:\n  " +
    ways.join('\n  ');

  /** The fixture with another island. `files` are the ones that it needs beside it. */
  const withWidget = async (source: string, files: Record<string, string> = {}): Promise<string> => {
    const root = await workingCopy('build-only-in-pack');
    for (const [file, text] of Object.entries({ 'Widget.tsx': source, ...files })) {
      await writeFile(join(root, 'src', file), text, 'utf8');
    }
    return root;
  };

  test('routeTo', async () => {
    await expect(buildFixture('build-only-in-pack')).rejects.toThrow(
      refusal('src/pack.ts → src/Widget.tsx → hardkopy/build-library/route'),
    );
  });

  test('markdown', async () => {
    const root = await withWidget(
      `import { md } from './md-vocabulary.tsx';\nexport const Widget = () => md\`# About\`;\n`,
    );
    await expect(buildSite(root)).rejects.toThrow(
      refusal('src/pack.ts → src/Widget.tsx → src/md-vocabulary.tsx → hardkopy/build-library/markdown'),
    );
  });

  test("the markdown of a page, which the island doesn't use", async () => {
    const root = await withWidget(
      `import { metadata } from './about/index.tsx';\nexport const Widget = () => <b>{metadata.title}</b>;\n`,
    );
    await expect(buildSite(root)).rejects.toThrow(
      refusal(
        'src/pack.ts → src/Widget.tsx → src/about/index.tsx → src/about/about.md → src/md-vocabulary.tsx → hardkopy/build-library/markdown',
      ),
    );
  });

  test('in a part that it loads later', async () => {
    const root = await withWidget(
      `import { lazy } from 'react';\nexport const Widget = lazy(() => import('./Later.tsx'));\n`,
      {
        'Later.tsx':
          `import { routeTo } from '#hardkopy/build-library/route.ts';\n` +
          `export default () => <a href={routeTo(import.meta)}>Later</a>;\n`,
      },
    );
    await expect(buildSite(root)).rejects.toThrow(
      refusal('src/pack.ts → src/Widget.tsx → src/Later.tsx → hardkopy/build-library/route'),
    );
  });
});

test('a pack can come from a package', async () => {
  const root = await workingCopy('pack-from-package');
  const installed = join(root, 'node_modules', 'acme-consent');
  await mkdir(installed, { recursive: true });
  const manifest = { name: 'acme-consent', type: 'module', exports: { './pack': './pack.js' } };
  await writeFile(join(installed, 'package.json'), JSON.stringify(manifest), 'utf8');
  // what pack() returns, because the name #hardkopy/ means nothing to a package
  await writeFile(
    join(installed, 'pack.js'),
    `export default { url: import.meta.url, islands: { Consent: () => {} } };\n`,
    'utf8',
  );
  await buildSite(root);
  const html = await readFile(join(root, 'out', 'site', 'index.html'), 'utf8');
  expect(html).toMatch(/<link rel="stylesheet" href="\/assets\/[^"]+\.css"/);
  expect(html).toMatch(/<script type="module" src="\/assets\/[^"]+\.js"/);
});

/* A site can start an island with a hydrateRoot of its own, which doesn't know about
   the prefix. */
test("the ids in a page's only island get no prefix", async () => {
  const root = await buildFixture('island');
  const html = await readFile(join(root, 'out', 'site', 'widget.html'), 'utf8');
  expect(html).toContain('data-island="Counter"');
  expect(html).not.toContain('data-id-prefix');
});

test('an island name two lineage packs declare fails the build', async () => {
  await expect(buildFixture('duplicate-island-name')).rejects.toThrow(
    /\[prerender] \/: island "Widget" is declared by two packs in this page's lineage/,
  );
});

test('an island container no lineage pack declares fails the build', async () => {
  await expect(buildFixture('uncovered-island-container')).rejects.toThrow(
    /\[prerender] \/: island container\(s\) no pack in this page's lineage declares: Ghost/,
  );
});

/* The stage phase runs in prepare(), before a build exists to refuse anything,
   so this one is asserted against the verb that owns it. The fixture has no
   store/ directory at all — the misconfiguration a fresh, unpulled checkout
   presents. Staging writes only under out/, and the refusal fires before even
   that, so the committed fixture is driven in place. */
test('an asset store that does not exist fails the prepare', async () => {
  const root = fixtureRoot('absent-store');

  await expect(prepareSite(root, { assetStore: storeOf(root) })).rejects.toThrow(
    /\[stage] asset store not found: .*absent-store[\\/]store — populate it first/,
  );
});

/* The refusal's positive counterpart, and the whole chain in one read: the
   store mirrors into out/asset-root/ at stage, the stylesheet's url() picks the
   font up there, the bundler hashes and emits it, and the page links the
   stylesheet — store to page, off the artifact alone. The fixture's committed
   store/ plays the shared asset store's local mirror. */
test('a store asset reaches the page', async () => {
  const root = fixtureRoot('store-font');
  await buildSite(root, { assetStore: storeOf(root) });
  const siteDir = join(root, 'out', 'site');

  /* Reading the mirrored copy proves the stage half outright — and pins the
     size, because the rest means nothing if vite inlines the font: a file
     under assetsInlineLimit (4096 bytes, vite 8.4.6) becomes a data: URI in
     the css instead of an emitted file, so the fixture's font is padded past
     the limit and a shrunk one fails here, by name. */
  const staged = await stat(join(root, 'out', 'asset-root', 'font', 'present.woff2'));
  expect(staged.size).toBeGreaterThan(4096);

  const html = await readFile(join(siteDir, 'index.html'), 'utf8');
  const cssHref = /<link rel="stylesheet" href="([^"]+)"/.exec(html)?.[1];
  expect(cssHref).toBeDefined();

  const css = await readFile(join(siteDir, cssHref!), 'utf8');
  const fontRef = /url\(([^)]+)\)/.exec(css)?.[1]?.replace(/["']/g, '');
  expect(fontRef).toContain('present');
  await access(join(siteDir, fontRef!));
});

/* The image half of the asset story, read off one build of the image fixture
   (internal/image-modules.ts). */
test.describe('images', () => {
  let root: string;
  let html: string;

  test.beforeAll(async () => {
    root = fixtureRoot('image');
    await buildSite(root, { assetStore: storeOf(root) });
    html = await readFile(join(root, 'out', 'site', 'index.html'), 'utf8');
  });

  /* Byte equality is the no-transform claim, proven on a gif because
     re-encoding is what would destroy an animation. */
  test('an imported image reaches the page byte-identical', async () => {
    const url = /\/assets\/image\/big-[0-9a-f]{8}\.gif/.exec(html)?.[0];
    expect(url).toBeDefined();
    const emitted = await readFile(join(root, 'out', 'site', ...url!.split('/')));
    const source = await readFile(join(root, 'src', 'big.gif'));
    expect(emitted.equals(source)).toBe(true);
  });

  test('an over-limit image exports the same URL from both bindings', () => {
    const big = /<img id="big" src="([^"]+)"/.exec(html)?.[1];
    const bigUrl = /<img id="big-url" src="([^"]+)"/.exec(html)?.[1];
    expect(big).toMatch(/^\/assets\/image\/big-[0-9a-f]{8}\.gif$/);
    expect(bigUrl).toBe(big);
  });

  /* The inline threshold, pinned on the image side as the store-font test
     pins the css side: under vite's assetsInlineLimit (4096) the default
     export is a data: URI, while url still names an emitted file — which
     exists, so url can never dangle. */
  test('an under-limit image inlines its default while url stays a file', async () => {
    const dot = /<img id="dot" src="([^"]+)"/.exec(html)?.[1];
    const dotUrl = /<img id="dot-url" src="([^"]+)"/.exec(html)?.[1];
    expect(dot).toMatch(/^data:image\/png;base64,/);
    expect(dotUrl).toMatch(/^\/assets\/image\/dot-[0-9a-f]{8}\.png$/);
    await access(join(root, 'out', 'site', ...dotUrl!.split('/')));
  });

  /* mirrored.png exists only in the store: the short ref misses literally and
     resolves through out/asset-root — the fallback half of the resolution rule. */
  test('a store image resolves through the out/asset-root fallback', async () => {
    const url = /<img id="mirrored-url" src="([^"]+)"/.exec(html)?.[1];
    expect(url).toMatch(/^\/assets\/image\/mirrored-[0-9a-f]{8}\.png$/);
    await access(join(root, 'out', 'site', ...url!.split('/')));
  });
});

test('a dangling image import fails the build, naming ref and importer', async () => {
  await expect(buildFixture('dangling-image-import')).rejects.toThrow(
    /dangling image ref: \.\/absent\.png from src\/sitemap\.tsx — tried src\/absent\.png and out\/asset-root\/absent\.png/,
  );
});

/* The resolution rule's third arm: a ref that hits both trees is refused, not
   silently decided — either file could be the author's intent. */
test('an image both committed and in the store fails the build, naming both', async () => {
  const root = fixtureRoot('shadowed-image');
  await expect(buildSite(root, { assetStore: storeOf(root) })).rejects.toThrow(
    /ambiguous image ref: \.\/dup\.png from src\/sitemap\.tsx — both src\/dup\.png and out\/asset-root\/dup\.png exist/,
  );
});

/* Also asserted against its own verb, and for the sharper reason: the static
   server's only filesystem access is a per-request read, so it cannot tell an
   unbuilt site from a missing page — both are 404s under a line saying it is
   serving. workingCopy omits the fixture's own out/, which is what makes the
   defect. */
test('previewing an unbuilt site fails, naming the build command', async () => {
  const root = await workingCopy('minimal');

  expect(() => preview({ root })).toThrow(
    /\[preview] no built site at .*out.site — run `npm run build` first/,
  );
});

test('a sitemap module without a Sitemap default export fails the build', async () => {
  await expect(buildFixture('sitemap-without-default')).rejects.toThrow(
    /\/src\/sitemap\.tsx must default-export a Sitemap: \{ pages, shell }/,
  );
});

test('a pack identity that is not a file url fails the build', async () => {
  await expect(buildFixture('pack-not-a-file-url')).rejects.toThrow(
    /\[bundle] pack identity is not a file URL: https:\/\/cdn\.example\.com\/pack\.js/,
  );
});

/* The one row with no fixture defect behind it. vite 8.4.6 writes a manifest
   row for every input it is given, and an input it cannot resolve fails in
   rolldown first — so no site can produce a declared pack the manifest lacks.
   What the guard actually catches is Hardkopy and the bundler disagreeing
   about how rows are keyed, which arrives here as a drifted key on an
   otherwise real entry. The site is built clean first, so the drift is the
   only difference between the two halves. */
test('a pack absent from the bundle manifest fails the build', async () => {
  const root = await buildFixture('pack-not-in-manifest');
  const bundleDir = join(root, 'out', 'bundle');

  const sitePack: Pack = { url: pathToFileURL(join(root, 'src', 'pack.ts')).href, islands: {} };
  const entry = packEntry(root, sitePack);
  const drifted: PackEntry = { ...entry, manifestKey: `${entry.manifestKey}?stale` };

  await expect(bundlePacks(root, bundleDir, [drifted])).rejects.toThrow(
    '[bundle] pack not found in bundle manifest: src/pack.ts?stale',
  );
});

/** What the build of a fixture prints, as the author of a site sees it. In a
    process of its own, because React reads NODE_ENV once, as it is loaded. */
async function printedByBuild(name: string, nodeEnv?: string): Promise<string> {
  const env = { ...process.env };
  delete env['NODE_ENV'];
  if (nodeEnv !== undefined) env['NODE_ENV'] = nodeEnv;
  const program = `import { buildFixture } from './fixture.ts'; await buildFixture('${name}');`;
  const { stdout, stderr } = await promisify(execFile)(
    process.execPath,
    ['--input-type=module', '--eval', program],
    { cwd: import.meta.dirname, env },
  );
  return stdout + stderr;
}

test('the last line names a pack that only has styles', async () => {
  expect(await printedByBuild('pack-not-in-manifest')).toMatch(
    /\nBuilt 1 pages\. Packs: \/assets\/pack-[^/]+\.css\n$/,
  );
});

/* Such a site works, so nobody would notice unless the build says it. */
test('a build with another NODE_ENV says that its scripts are development versions', async () => {
  expect(await printedByBuild('island', 'test')).toContain(
    '[bundle] NODE_ENV is "test", so the scripts have the development version of React',
  );
  expect(await printedByBuild('island')).not.toContain('NODE_ENV');
});

/* Write mode (design/goal.md's second authoring mode), read off one build of
   the prose fixture. The highlight policy is pinned here beside the tests
   that depend on it: the grammar below is what the fenced-block assertion
   asks shiki to have loaded. */
test.describe('write mode', () => {
  let root: string;
  let html: string;

  test.beforeAll(async () => {
    root = await buildFixture('prose', {
      highlight: { theme: 'github-light', langs: ['ts'] },
      assetStore: storeOf(fixtureRoot('prose')),
    });
    html = await readFile(join(root, 'out', 'site', 'index.html'), 'utf8');
  });

  /* The data-md markers are stamped by the fixture's own components, so each
     match proves the construct routed through the site's vocabulary rather
     than some default rendering. */
  test("a .md file renders into the page through the site's vocabulary", () => {
    expect(html).toContain('<h1 id="write-mode">Write mode</h1>');
    expect(html).toContain('<a data-md="link" href="https://commonmark.org/">CommonMark</a>');
    expect(html).toContain('<code data-md="inline-code">inline code</code>');
  });

  /* The ${} value is real JavaScript, evaluated before the tag runs; the
     template is indented in article.tsx, so the exact one-line paragraph also
     proves the dedent. */
  test('the md tag renders inline prose with the value spliced in', () => {
    expect(html).toContain('<p>Written against node 26, spliced mid-sentence.</p>');
  });

  /* A colored token span is what distinguishes the loaded grammar from
     shiki's plaintext fallback, which emits the block in one unstyled span. */
  test('a fenced block is highlighted through the declared grammar', () => {
    expect(html).toContain('data-md="code-block"');
    expect(html).toContain('class="shiki');
    expect(html).toMatch(/<span style="color:[^"]*">const<\/span>/);
  });

  /* The md image contract, every ref shape in one page of prose
     (src/prose.md), each through the vocabulary's data-md marker:
     - a committed under-limit png inlines (the default binding is what a ref
       map carries)
     - one store gif referenced by EVERY admitted spelling — the clean ./ref,
       the absolute /asset-root/ form, and the literal ../out/asset-root path
       an author writes for IDE preview — lands on one URL
     - an http(s) ref passes through verbatim */
  test('md image refs render through the vocabulary, resolved', async () => {
    const images = new Map(
      [...html.matchAll(/<img data-md="image" src="([^"]*)" alt="([^"]*)"/g)].map((m) => [
        m[2]!,
        m[1]!,
      ]),
    );
    expect(images.get('diagram')).toMatch(/^data:image\/png;base64,/);
    expect(images.get('shot')).toMatch(/^\/assets\/image\/shot-[0-9a-f]{8}\.gif$/);
    expect(images.get('shot again')).toBe(images.get('shot'));
    expect(images.get('shot absolute')).toBe(images.get('shot'));
    expect(images.get('external')).toBe('https://example.com/ext.png');
    await access(join(root, 'out', 'site', ...images.get('shot')!.split('/')));
  });

  /* The type half of the .md import (internal/sidecar.ts): the mirror
     under out/sidecar/ is where tsconfig rootDirs points, and the header line
     is the generated-file self-identification rules.md mandates. What no
     family can prove — that tsc resolves through the mirror — is on
     doc/code/testing.md's list. */
  test('prepare writes a sidecar for every .md', async () => {
    const sidecar = await readFile(join(root, 'out', 'sidecar', 'prose.d.md.ts'), 'utf8');
    expect(sidecar).toMatch(/^\/\/ Code generated .* DO NOT EDIT\.\n/);
  });

  /* Same mechanism, image kind: the fixture's committed diagram.png gets the
     two-export image declaration — default (URL or data: URI) and url (always
     an emitted file). */
  test('prepare writes a sidecar for every image', async () => {
    const sidecar = await readFile(join(root, 'out', 'sidecar', 'diagram.d.png.ts'), 'utf8');
    expect(sidecar).toMatch(/^\/\/ Code generated .* DO NOT EDIT\.\n/);
    expect(sidecar).toContain('export default src;');
    expect(sidecar).toContain('export declare const url: string;');
  });
});

/* The defect is in what the test passes and not in the fixture: the prose site
   has a fenced ts block, and here it gets no highlight policy. */
test('highlighting code without a highlight policy fails the build', async () => {
  const assetStore = storeOf(fixtureRoot('prose'));
  await expect(buildFixture('prose', { assetStore })).rejects.toThrow(
    /\[prerender] a page highlights "ts" code, but the site sets no highlight policy — pass one to build\(\) and dev\(\)/,
  );
});

/* The md side of the dangling refusal: the generated module imports the ref,
   so the same resolution rule fails it — naming the .md file, because the md
   module's id IS the .md path. */
test('a dangling md image ref fails the build, naming the md file', async () => {
  await expect(buildFixture('dangling-md-image')).rejects.toThrow(
    /dangling image ref: \.\/missing\.png from src\/prose\.md/,
  );
});

/* The class that is neither checked nor external: refused at transform, so
   prose refs stay relative, \/asset-root\/, or http(s) — narrow otherwise,
   widen only on demand. */
test('a root-absolute md image ref fails the build', async () => {
  await expect(buildFixture('root-absolute-md-image')).rejects.toThrow(
    /root-absolute image ref in src\/prose\.md: !\[]\(\/foo\.png\) — a prose ref is relative, \/asset-root\/…, or http\(s\)/,
  );
});

/* The mirror's other half, asserted nowhere until images made it matter: a
   sidecar whose source is gone is deleted, not left behind to typecheck a
   dangling import. Driven on a copy because the defect is made by deleting
   source. */
test('prepare prunes the sidecar of a deleted source', async () => {
  const root = await workingCopy('prose');
  await prepareSite(root);
  const sidecar = join(root, 'out', 'sidecar', 'diagram.d.png.ts');
  await access(sidecar);

  await rm(join(root, 'src', 'diagram.png'));
  await prepareSite(root);
  await expect(access(sidecar)).rejects.toThrow();
});

/* The derived document (BuildOptions.canonicalBase). The island fixture for
   its two routes: the file lists the declared routes in declaration order —
   the extensionless URLs a crawler fetches, not the .html files they resolve
   to. Exact equality because the format IS the claim (sitemaps.org), and a
   diff here should read as the protocol violation it is. */
test('a canonical base derives sitemap.xml from the declared routes', async () => {
  const root = await buildFixture('island', { canonicalBase: 'https://island.example' });
  const xml = await readFile(join(root, 'out', 'site', 'sitemap.xml'), 'utf8');
  expect(xml).toBe(
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
      '<url><loc>https://island.example/</loc></url>\n' +
      '<url><loc>https://island.example/widget</loc></url>\n' +
      '</urlset>\n',
  );
});

test('no canonical base, no sitemap.xml', async () => {
  const root = await buildFixture('minimal');
  await expect(access(join(root, 'out', 'site', 'sitemap.xml'))).rejects.toThrow();
});

/* The third derived document (BuildOptions.robots): declared content written
   as declared, plus the one derived fact — the absolute Sitemap: line — when
   the build carries a canonical base. Exact equality: the whole file is the
   claim, trailing-newline ensurance included. */
test('declared robots content derives robots.txt with the Sitemap line', async () => {
  const root = await buildFixture('feed', {
    canonicalBase: 'https://feed.example',
    robots: 'User-agent: *\nDisallow:',
  });
  const txt = await readFile(join(root, 'out', 'site', 'robots.txt'), 'utf8');
  expect(txt).toBe('User-agent: *\nDisallow:\n\nSitemap: https://feed.example/sitemap.xml\n');
});

/* The old tst-disallow shape: a do-not-index deploy declares disallow-all
   content and no canonicalBase — the content alone, no Sitemap line. */
test('no canonical base: robots.txt is the declared content alone', async () => {
  const root = await buildFixture('linked', { robots: 'User-agent: *\nDisallow: /\n' });
  const txt = await readFile(join(root, 'out', 'site', 'robots.txt'), 'utf8');
  expect(txt).toBe('User-agent: *\nDisallow: /\n');
});

test('robots content carrying its own Sitemap line fails the build', async () => {
  await expect(
    buildFixture('linked', { robots: 'User-agent: *\nSitemap: https://x.example/sitemap.xml' }),
  ).rejects.toThrow(
    /\[compose] robots content carries a Sitemap: line — it is derived: appended when canonicalBase is present/,
  );
});

test('empty robots content fails the build', async () => {
  await expect(buildFixture('linked', { robots: '\n' })).rejects.toThrow(
    /\[compose] robots content is empty — omit the option instead/,
  );
});

/* minimal's public/robots.txt is the verbatim path; declared content beside
   it would have compose overwrite one with the other. */
test('declared robots beside a public robots.txt fails the build', async () => {
  await expect(buildFixture('minimal', { robots: 'User-agent: *\nDisallow:' })).rejects.toThrow(
    '[compose] two things want to be the same file — drop one of them:\n' +
      '  out/site/robots.txt: public/robots.txt and the robots option',
  );
});

test('a public/ file that the build would replace fails the build, naming both', async () => {
  await expect(
    buildFixture('file-with-two-owners', { canonicalBase: 'https://owner.example' }),
  ).rejects.toThrow(
    '[compose] two things want to be the same file — drop one of them:\n' +
      '  out/site/sitemap.xml: public/sitemap.xml and the one that the build makes from canonicalBase\n' +
      '  out/site/news.atom: public/news.atom and the feed "News"\n' +
      '  out/site/index.html: public/index.html and the page /\n' +
      '  out/site/blog: public/blog and a folder for the page /blog/first',
  );
});

/* The build writes to out/site/ after it has copied public/ there. If the copy
   had a link in it, that would overwrite the author's own file. */
test('a link in public/ is published as the file that it points to', async () => {
  const root = await workingCopy('linked');
  const shared = join(root, 'shared', 'robots.txt');
  await mkdir(dirname(shared));
  await writeFile(shared, 'from the author', 'utf8');
  await mkdir(join(root, 'public'), { recursive: true });
  await symlink('../shared/robots.txt', join(root, 'public', 'robots.txt'));

  await symlink('.', join(root, 'public', 'all'));
  await expect(buildSite(root)).rejects.toThrow(
    '[compose] public/all is a link to a folder that it is in itself',
  );
  await unlink(join(root, 'public', 'all'));

  await expect(buildSite(root, { robots: 'User-agent: *' })).rejects.toThrow(
    '  out/site/robots.txt: public/robots.txt and the robots option',
  );
  await buildSite(root);
  const published = join(root, 'out', 'site', 'robots.txt');
  expect((await lstat(published)).isFile()).toBe(true);
  expect(await readFile(published, 'utf8')).toBe('from the author');
});

/* The next build has to delete the folder again, and couldn't if it was read-only
   too. */
test('a link in public/ to a read-only folder is published as a folder that is not', async () => {
  const root = await workingCopy('linked');
  const shared = join(root, 'shared');
  await mkdir(shared);
  await writeFile(join(shared, 'font.txt'), 'from the author', 'utf8');
  await mkdir(join(root, 'public'), { recursive: true });
  await symlink('../shared', join(root, 'public', 'font'));
  await chmod(shared, 0o555);
  try {
    await buildSite(root);
  } finally {
    await chmod(shared, 0o755);
  }
  const published = join(root, 'out', 'site', 'font');
  expect((await stat(published)).mode & 0o200).toBe(0o200);
  await access(join(published, 'font.txt'));
});

/* An author who sees a build fail still has the site from before. The refusal
   here is the last one that compose makes about its own documents. */
test('a refused build leaves the last good site in place', async () => {
  const root = await workingCopy('linked');
  await buildSite(root);
  const kept = join(root, 'out', 'site', 'kept.txt');
  await writeFile(kept, 'from the last good build', 'utf8');
  await expect(buildSite(root, { robots: '\n' })).rejects.toThrow('robots content is empty');
  await access(kept);
});

/* Pictures are what Hardkopy publishes from an import. Anything else that Vite
   can import works in dev, and would be missing from the site. */
test('an imported file that the site would lack fails the build', async () => {
  const refusal = await buildFixture('unpublished-file').then(
    () => 'nothing was refused',
    (err: Error) => err.message,
  );
  for (const [url, place, instead] of [
    ['/src/clip.mp4', 'src of <video>', '/clip.mp4'],
    ['/src/price-list.pdf', 'data of <object>', '/price-list.pdf'],
  ]) {
    expect(refusal).toContain(
      `/: ${url} in the ${place} is a file of the project that the built site doesn't have — put it in public/, and write the address it then has: ${instead}`,
    );
  }
  expect(refusal).toContain(
    'write the address it then has: /tour.mp4, or a full address if the host has the file anyway',
  );
  expect(refusal).toContain(
    '/: /public/logo.svg in the src of <img> names a file by its place in the project — its address on the site is /logo.svg',
  );
  expect(refusal).toContain(
    "/: /src/menu.ts in the src of <script> is a file of the project that the built site doesn't have — scripts and styles get to the browser through a pack, so import it in one",
  );
  expect(refusal).toContain(
    "/: link /src/price-list.pdf is a file of the project that the built site doesn't have — put it in public/, and write the address it then has: /price-list.pdf",
  );
  expect(refusal).toContain(
    "/: /src/clip.mp4 in the props of the island Player is a file of the project that the built site doesn't have",
  );
  expect(refusal).toContain(
    '/: link /src/sitemap.tsx names a page by its place in the project — its address on the site is /',
  );
  expect(refusal).toContain(
    "/: /src/team.png in the src of <img> is a file of the project that the built site doesn't have — import the picture",
  );
  expect(refusal).toContain('— a font gets to the browser through a stylesheet in a pack');
  expect(refusal).not.toContain('/api/');
  expect(refusal).not.toContain('/chart/');
  expect(refusal).not.toContain('/src/menu.ts in the props');
});

test('a picture is published only if the site shows it, and the build says so', async () => {
  expect(await printedByBuild('draft')).toContain(
    '\n  not published, because nothing on the site shows it: src/draft/unfinished.webp\n',
  );
  const root = fixtureRoot('draft');
  const published = await readdir(join(root, 'out', 'site', 'assets', 'image'));
  expect(published.sort()).toEqual([
    expect.stringMatching(/^Q&A-[0-9a-f]{8}\.png$/),
    expect.stringMatching(/^cover-[0-9a-f]{8}\.png$/), // the draft's, and on every page
    expect.stringMatching(/^late-[0-9a-f]{8}\.gif$/),
    expect.stringMatching(/^share-[0-9a-f]{8}\.png$/), // in a file of public/
  ]);
});

/* The other derived document (declaration/feed.ts): entry data the fixture
   mapped from its own metadata becomes an Atom document at the declared path.
   Exact equality again — declaration order, date-only values as UTC
   midnight, entity escaping, and the feed-level updated as the newest
   entry's rather than the build clock. */
test('declared feeds derive their atom documents', async () => {
  const root = await buildFixture('feed', { canonicalBase: 'https://feed.example' });
  const atom = await readFile(join(root, 'out', 'site', 'feed', 'site.atom'), 'utf8');
  expect(atom).toBe(
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<feed xmlns="http://www.w3.org/2005/Atom">\n' +
      '<title>Feed fixture</title>\n' +
      '<id>https://feed.example/feed/site.atom</id>\n' +
      '<link rel="self" href="https://feed.example/feed/site.atom"/>\n' +
      '<link rel="alternate" href="https://feed.example/"/>\n' +
      '<updated>2026-04-01T00:00:00Z</updated>\n' +
      '<author><name>Fixture Author</name></author>\n' +
      '<entry>\n' +
      '<title>Feed home</title>\n' +
      '<id>https://feed.example/</id>\n' +
      '<link rel="alternate" href="https://feed.example/"/>\n' +
      '<published>2026-01-05T00:00:00Z</published>\n' +
      '<updated>2026-01-05T00:00:00Z</updated>\n' +
      '<summary>The home page.</summary>\n' +
      '</entry>\n' +
      '<entry>\n' +
      '<title>Second</title>\n' +
      '<id>https://feed.example/second</id>\n' +
      '<link rel="alternate" href="https://feed.example/second"/>\n' +
      '<published>2026-02-10T00:00:00Z</published>\n' +
      '<updated>2026-03-01T00:00:00Z</updated>\n' +
      '<summary>The second page.</summary>\n' +
      '</entry>\n' +
      '<entry>\n' +
      '<title>An announcement &amp; a &lt;test&gt;</title>\n' +
      '<id>urn:fixture:announce-1</id>\n' +
      '<updated>2026-04-01T00:00:00Z</updated>\n' +
      '<content>The update itself — &lt;escaped&gt; &amp; &apos;quoted&apos;.</content>\n' +
      '</entry>\n' +
      '</feed>\n',
  );
});

/* The feed refusals, each a fixture with one deliberate defect — except the
   first, whose defect is the missing option, so the clean feed fixture is
   driven without it. */
test('feeds without a canonical base fail the build', async () => {
  await expect(buildFixture('feed')).rejects.toThrow(
    /\[compose] feeds are declared but canonicalBase is not/,
  );
});

test('a feed whose path is not one of a file fails the build', async () => {
  const root = await workingCopy('feed');
  const sitemap = join(root, 'src', 'sitemap.tsx');
  const source = await readFile(sitemap, 'utf8');
  expect(source).toContain(`path: '/feed/site.atom'`);
  for (const path of ['/feed/', '', '/feed/..']) {
    await writeFile(sitemap, source.replace('/feed/site.atom', path), 'utf8');
    await expect(buildSite(root, { canonicalBase: 'https://feed.example' })).rejects.toThrow(
      `the path of the feed "Feed fixture" isn't one of a file: "${path}" — e.g. /blog.atom`,
    );
  }
});

test('a feed with no entries fails the build', async () => {
  await expect(
    buildFixture('feed-empty', { canonicalBase: 'https://feed.example' }),
  ).rejects.toThrow(/\[compose] feed \/feed\/site\.atom has no entries/);
});

test('a malformed entry date fails the build, naming entry and field', async () => {
  await expect(
    buildFixture('feed-bad-date', { canonicalBase: 'https://feed.example' }),
  ).rejects.toThrow(
    /\[compose] feed \/feed\/site\.atom: entry "When\?" updated is not a date: March 1st/,
  );
});

test('a linkless entry without an id fails the build', async () => {
  await expect(
    buildFixture('feed-entry-without-id', { canonicalBase: 'https://feed.example' }),
  ).rejects.toThrow(/\[compose] feed \/feed\/site\.atom: entry "Who am I\?" has no link and no id/);
});

test('an entry with neither link nor content fails the build', async () => {
  await expect(
    buildFixture('feed-entry-without-content', { canonicalBase: 'https://feed.example' }),
  ).rejects.toThrow(
    /\[compose] feed \/feed\/site\.atom: entry "About what\?" has neither link nor content/,
  );
});

/* The reference system (design/goal.md's References): a link names a page by
   source file or by route, resolves to the page's actual route while it
   renders, and everything left in the emitted HTML is audited at compose.
   The linked fixture is the positive control — every admitted form on one
   site; the refusal fixtures each break one claim. */
test.describe('page references', () => {
  let root: string;

  test.beforeAll(async () => {
    root = await buildFixture('linked');
  });

  /* one/prose.md writes the same page four ways — file, dir, rooted, rooted
     with a fragment — and every form lands on the derived route, because
     resolution goes file → page → route rather than rewriting strings. */
  test('md link forms all resolve to the target route', async () => {
    const html = await readFile(join(root, 'out', 'site', 'one.html'), 'utf8');
    const hrefs = [...html.matchAll(/<a href="([^"]*)"/g)].map((m) => m[1]);
    expect(hrefs).toEqual(['#top', '/two', '/two', '/two', '/two#details', 'https://example.com/']);
  });

  /* The typed TSX idiom: import the page's exported identity, ask routeTo.
     The raw-but-valid string href beside it is the audit's positive case. */
  test('routeTo resolves a page identity to its derived route', async () => {
    const html = await readFile(join(root, 'out', 'site', 'index.html'), 'utf8');
    expect(html).toContain('<a id="one-link" href="/one">');
    expect(html).toContain('<a id="two-link" href="/two">');
  });

  test('routeTo works directly in the shell', async () => {
    const html = await readFile(join(root, 'out', 'site', 'one.html'), 'utf8');
    expect(html).toContain('<link rel="help" href="/two"/>');
  });
});

test('routeTo at the top of a file is refused, saying where to call it', async () => {
  await expect(buildFixture('route-to-outside-render')).rejects.toThrow(
    /routeTo: a page only has an address while a page is being rendered — do this in a component or in the shell, not at the top of a file/,
  );
});

/* An address is escaped in a page, and a file, a route or an id isn't. The
   markdown parser escapes every address, an editor escapes the ones that it
   completes, and an author types either. All of them name the same thing. */
test('a link is found whether or not its address is escaped', async () => {
  const root = await buildFixture('accented');
  const home = await readFile(join(root, 'out', 'site', 'index.html'), 'utf8');
  const targets = [...home.matchAll(/<a href="([^"]*)"/g)].map((m) => decodeURIComponent(m[1]!));
  expect(targets).toEqual([
    '/café', // file
    '/café', // folder
    '/café', // folder, escaped
    '/café', // address
    '/café', // address, escaped
    '/café#crème-brûlée',
    '/my-notes', // folder with a space
    '/my-notes', // folder with a space, escaped
    '/offer', // folder with a %
    '/price list.txt',
    '/café', // reference
    '/café', // typed in TSX
    '/café', // typed in TSX, escaped
    '/offer#déjà-vu', // id with escapes
  ]);
});

/* GitHub's rule, so an anchor that an editor completes in a .md file is right on
   the site too. A page is one document however many files it is made of, so the
   number that tells equal headings apart counts across all of them. A file's own
   links still go to its own headings. */
test('a heading in markdown has an id made from its words, unique on the page', async () => {
  const root = await buildFixture('heading');
  const html = await readFile(join(root, 'out', 'site', 'index.html'), 'utf8');
  const headings = [...html.matchAll(/<h[1-6]([^>]*)>/g)].map((m) => /^ id="(.*)"$/.exec(m[1]!)?.[1]);
  expect(headings).toEqual([
    'getting-started',
    'installing',
    'the---watch-option-and-why-its-slow',
    'example',
    'example-1',
    'example-1-1',
    undefined, // '???' has no letter to make an id from
    'version-20-notes',
  ]);
  expect(html).toContain('<a href="#example-1">the example in this file</a>');
  // the count starts again on each page
  const other = await readFile(join(root, 'out', 'site', 'other.html'), 'utf8');
  expect(other).toContain('<h1 id="getting-started">');
  expect(other).toContain('href="/#version-20-notes"');
});

test('a heading gets a number if the site gave its id to something else', async () => {
  const root = await buildFixture('heading');
  const html = await readFile(join(root, 'out', 'site', 'clash.html'), 'utf8');
  const withId = [...html.matchAll(/<(?:section|h[1-6])[^>]*>/g)].map(([tag]) => tag);
  expect(withId).toEqual([
    '<section id="price">',
    '<h1 id="price-1">',
    '<h2 id="per-m">',
    '<h1 id="price-2">', // the same markdown again
    '<h2 id="per-m-1">',
  ]);
  // the text's own link still goes to what the site gave the id to
  expect(html).toContain('The <a href="#price">price</a>');
  // made by the page itself, from a render of its own
  expect(html).toContain('<li><a href="#per-m">Per m²</a></li>');
});

/* The site has used an id by the time that its heading turns out to be on the page
   twice. */
test('whatever a site makes from the id of a heading leads to that heading', async () => {
  const root = await buildFixture('heading');
  const html = await readFile(join(root, 'out', 'site', 'api.html'), 'utf8');
  const parts = [...html.matchAll(/<(?:a href|h\d id)="[^"]*">/g)].map(([tag]) => tag);
  expect(parts).toEqual([
    // the contents
    '<a href="#open">',
    '<a href="#result">',
    '<a href="#close">',
    '<a href="#result-1">',
    '<a href="#open">', // read at the top of the page's file
    // the text
    '<h2 id="open">',
    '<a href="#open">',
    '<a href="#result">',
    '<h3 id="result">',
    '<a href="#result">',
    '<a href="#close">', // contents of the second one alone
    '<a href="#result-1">',
    '<h2 id="close">',
    '<a href="#close">',
    '<a href="#result-1">',
    '<h3 id="result-1">',
    '<a href="#result-1">',
  ]);
});

/* Both are the same piece of HTML, which was there before the page was rendered. */
test('a heading gets a number even if the site rendered it at the top of a file', async () => {
  const root = await workingCopy('heading');
  await writeFile(
    join(root, 'src', 'other', 'index.tsx'),
    `import { renderToStaticMarkup } from 'react-dom/server';
import { md } from '../md-vocabulary.tsx';
const __html = renderToStaticMarkup(md\`## Refunds\`);
export const src = import.meta;
export const metadata = { title: 'Other' };
export const body = () => <><p dangerouslySetInnerHTML={{ __html }} /><p dangerouslySetInnerHTML={{ __html }} /></>;
`,
    'utf8',
  );
  await buildSite(root);
  const html = await readFile(join(root, 'out', 'site', 'other.html'), 'utf8');
  expect(html).toContain('<h2 id="refunds">');
  expect(html).toContain('<h2 id="refunds-1">');
});

test('a dangling md link ref fails at transform, naming the md file', async () => {
  await expect(buildFixture('dangling-md-link')).rejects.toThrow(
    /dangling md link ref: \(\.\/missing-notes\.tsx\) in src\/prose\.md — no file at src\/missing-notes\.tsx/,
  );
});

test('an md link to a file no page claims fails, naming the dir\u2019s page', async () => {
  await expect(buildFixture('md-link-not-a-page')).rejects.toThrow(
    /\[prerender] md link \(\.\/notes\.md\) in src\/prose\.md: src\/notes\.md is not in the sitemap's list of pages — link its folder, which is the page at \/$/,
  );
});

/* The folder is in the folder of another page, which isn't the one that was meant. */
test('an md link to the folder of a page that is not in the list says only that', async () => {
  const root = await workingCopy('md-link-not-a-page');
  for (const folder of ['email', 'v1.2']) {
    await mkdir(join(root, 'src', folder), { recursive: true });
    await writeFile(join(root, 'src', 'prose.md'), `[That](./${folder})`, 'utf8');
    await expect(buildSite(root)).rejects.toThrow(
      new RegExp(`src/${folder} is not in the sitemap's list of pages$`),
    );
  }
});

test('an md link to a file such as a PDF is refused, saying where to put it', async () => {
  const root = await workingCopy('md-link-not-a-page');
  await writeFile(join(root, 'src', 'price list.pdf'), '%PDF', 'utf8');
  await writeFile(join(root, 'src', 'prose.md'), '[Prices](<./price list.pdf>)', 'utf8');
  await expect(buildSite(root)).rejects.toThrow(
    'src/price list.pdf is a file and not a page — put it in public/, and write the address it then has: /price%20list.pdf',
  );
});

test('a dangling rooted md link fails while the page renders', async () => {
  await expect(buildFixture('dangling-md-route-link')).rejects.toThrow(
    /\[prerender] md link \(\/definitely-not-a-route\) in src\/prose\.md: \/definitely-not-a-route is not a declared route/,
  );
});

test('routeTo on a module no page claims fails, naming the module', async () => {
  await expect(buildFixture('route-to-unknown')).rejects.toThrow(
    /\[prerender] routeTo: src\/helper\/thing\.tsx is not in the sitemap's list of pages/,
  );
});

/* The audit over emitted HTML — the net under the typed forms. Its miss
   message carries the leaf-first hint: the fixture's declared page is nested
   three dirs deep, and the dangling href names just the leaf. */
test('a dangling raw href fails the audit with the leaf-first hint', async () => {
  await expect(buildFixture('dangling-tsx-href')).rejects.toThrow(
    /\[compose] broken page references:\n {2}\/: link \/tuning matches no declared route or emitted file — did you mean \/guide\/advanced\/tuning\?/,
  );
});

test('a fragment link to an absent id fails the audit', async () => {
  await expect(buildFixture('dangling-anchor')).rejects.toThrow(
    /\/: link \/section#absent — \/section has no id "absent"/,
  );
});

test('a duplicate id within one page fails the audit', async () => {
  await expect(buildFixture('duplicate-id')).rejects.toThrow(
    /\/: duplicate id "dup" — ids must be unique within a page/,
  );
});

test('a link to a redirect fails the audit, naming the real target', async () => {
  await expect(buildFixture('link-to-redirect')).rejects.toThrow(
    /\/: link \/old-name points at a redirect — link its target \/ directly/,
  );
});

test("a link to a page's file fails the audit, naming the page's URL", async () => {
  await expect(buildFixture('link-to-page-file')).rejects.toThrow(
    /\/: link \/other\.html names a page's file, not its URL — link \/other/,
  );
});

/* The route table's own refusals (internal/routes.ts): identity and
   derivation misdeclarations stop the build before any page renders. */
test('two pages declaring one route fail, naming both dirs', async () => {
  await expect(buildFixture('route-collision')).rejects.toThrow(
    /routes collide: \/collide declared by src\/ and src\/other\//,
  );
});

test('two pages claiming one directory fail', async () => {
  await expect(buildFixture('page-dir-shared')).rejects.toThrow(
    /two pages claim src\/ — routes \/ and \/other; a directory is one page's identity/,
  );
});

test('a routeless page without a pageRoot fails', async () => {
  await expect(buildFixture('route-underived')).rejects.toThrow(
    /page src\/thing\/ declares no route and the sitemap no pageRoot — declare one of them/,
  );
});

/* Redirects: target-checked at the table, emitted as byte-pinned stubs at
   compose, absent from sitemap.xml. */
test('a redirect to an undeclared route fails', async () => {
  await expect(buildFixture('redirect-dangling-to')).rejects.toThrow(
    /redirect \/old -> \/nowhere: \/nowhere is not a declared route/,
  );
});

test('a redirect from a declared route fails', async () => {
  await expect(buildFixture('redirect-from-collision')).rejects.toThrow(
    /redirect from \/ collides with the declared route \//,
  );
});

test('a declared redirect emits its stub and stays out of sitemap.xml', async () => {
  const root = await buildFixture('redirects', { canonicalBase: 'https://redirect.example' });
  const stub = await readFile(join(root, 'out', 'site', 'old-place.html'), 'utf8');
  expect(stub).toBe(
    '<!doctype html>\n' +
      '<html lang="en"><head><meta charset="utf-8">\n' +
      '<title>Moved</title>\n' +
      '<meta name="robots" content="noindex">\n' +
      '<meta http-equiv="refresh" content="0;url=/new-place">\n' +
      '<link rel="canonical" href="https://redirect.example/new-place">\n' +
      '</head><body><p>Moved to <a href="/new-place">/new-place</a>.</p></body></html>\n',
  );
  const xml = await readFile(join(root, 'out', 'site', 'sitemap.xml'), 'utf8');
  expect(xml).not.toContain('old-place');
});

/* The declared unknown-route page: emitted as 404.html, never a route — and
   its own pack rides the same lineage machinery as a page's, so the emitted
   file carries the pack's script and the islands check covered it. */
test('a declared notFound page emits 404.html outside sitemap.xml', async () => {
  const root = await buildFixture('not-found', { canonicalBase: 'https://nf.example' });
  const html = await readFile(join(root, 'out', 'site', '404.html'), 'utf8');
  expect(html).toContain('404 fixture page');
  expect(html).toContain('data-island="Missing"');
  expect(html).toMatch(/<script type="module" src="\/assets\/[^"]+\.js"><\/script>/);
  const xml = await readFile(join(root, 'out', 'site', 'sitemap.xml'), 'utf8');
  expect(xml).not.toContain('404');
});

/* The refusal is what stands between a misdeclared page and a derived
   '..'-route — an outFile compose would write outside the artifact dir. */
test('a routeless page outside pageRoot is refused', async () => {
  await expect(buildFixture('page-outside-pageroot')).rejects.toThrow(
    /page src\/stray\/ lies outside pageRoot and declares no route — a route only derives under pageRoot/,
  );
});

/* The review round's refusals: classes the first cut left silent, each now
   fatal with a fixture behind it. */
test('an md link naming an image is refused, pointing at the embed form', async () => {
  await expect(buildFixture('md-link-to-image')).rejects.toThrow(
    /md link ref \(\.\/photo\.png\) in src\/prose\.md names an image — no image URL exists to link until something imports it; embed it with !\[]\(\.\/photo\.png\)/,
  );
});

test("a value inside a link's address is refused, saying what to write", async () => {
  await expect(buildFixture('md-value-in-address')).rejects.toThrow(
    /md template: a \$\{} value landed inside <a> href — values can only be spliced into prose text and inline code spans/,
  );
});

test('a rooted md link in a template is checked like a file link', async () => {
  await expect(buildFixture('dangling-md-template-link')).rejects.toThrow(
    /\[prerender] md link \(\/definitely-not-a-route\) in an md template: \/definitely-not-a-route is not a declared route/,
  );
});

test('a redirect stub colliding with a served file is refused', async () => {
  await expect(buildFixture('redirect-overwrites-file')).rejects.toThrow(
    '  out/site/old.html: public/old.html and the redirect from /old',
  );
});

test('a feed entry linking an undeclared route is refused', async () => {
  await expect(
    buildFixture('feed-dangling-link', { canonicalBase: 'https://f.example' }),
  ).rejects.toThrow(
    /\[compose] feed \/feed\/site\.atom: entry "Where\?" links \/nowhere, which is not a declared route/,
  );
});

test('a derived route is shape-checked like a declared one', async () => {
  await expect(buildFixture('derived-route-shape')).rejects.toThrow(
    `page src/bad name/: /bad name is not a route — it has to be '/' or '/segments', with no space, ? or # in it and no slash at the end`,
  );
});

test('a route with escapes in it is refused, saying how to write it', async () => {
  await expect(buildFixture('escaped-route')).rejects.toThrow(
    'redirect /caf%C3%A9 -> /: /caf%C3%A9 has escapes in it — write it as /café',
  );
});

test('a template with a backslash that takes its text away is refused', async () => {
  await expect(buildFixture('template-bad-escape')).rejects.toThrow(
    /md template: a backslash in it starts an escape .* write the backslash twice/,
  );
});

test('a page row without src is refused, naming the fix', async () => {
  await expect(buildFixture('missing-src')).rejects.toThrow(
    /page \/ has no src — every page module exports its identity: export const src = import\.meta;/,
  );
});

test('a same-page fragment to an absent id fails the audit', async () => {
  await expect(buildFixture('same-page-anchor')).rejects.toThrow(
    /\/: link #absent — this page has no id "absent"/,
  );
});

test('a redirect from declared twice is refused', async () => {
  await expect(buildFixture('duplicate-redirect-from')).rejects.toThrow(
    /redirect from \/old is declared twice/,
  );
});

/* The md template's passing case, beside its refusal above: a rooted link in
   a template resolves, and CommonMark's link title survives the vocabulary. */
test('a template link resolves with its title intact', async () => {
  const root = await buildFixture('linked');
  const html = await readFile(join(root, 'out', 'site', 'index.html'), 'utf8');
  expect(html).toContain('<a href="/two" title="the second page">two</a>');
});
