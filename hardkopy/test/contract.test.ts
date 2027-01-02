/* Both directions of the build contract, each visible from the build alone —
   no server, no browser (doc/code/testing.md):
   - refusals: one fixture per enforcement claim in design/rules.md, each a
     site with exactly one deliberate defect. The message is half of every
     assertion — an error that fires with the wrong message costs the reader
     the same as no error at all (doc/code/codebase-shared-model.md on guards
     as documentation)
   - rendering claims: fixtures that must build clean, read off the emitted
     html and the other files the verbs write */
import {
  access,
  lstat,
  mkdir,
  readdir,
  readFile,
  rm,
  stat,
  symlink,
  writeFile,
} from 'node:fs/promises';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { compile } from '#hardkopy/internal/build/compile.ts';
import { writeSite } from '#hardkopy/internal/build/write-site.ts';
import { preview } from '#hardkopy/tooling/preview.ts';
import {
  buildFixture,
  buildSite,
  editSitemap,
  fixtureRoot,
  prepareSite,
  storeOf,
  workingCopy,
  type SiteFacts,
} from './fixture.ts';

/* The positive control. Without it every refusal below could be passing
   because nothing builds at all. */
test('the minimal site builds clean', async () => {
  const root = await buildFixture('minimal');
  const html = await readFile(join(root, 'out', 'site', 'index.html'), 'utf8');
  expect(html).toContain('<h1>minimal</h1>');
});

test('a dangling css url() fails the build', async () => {
  await expect(buildFixture('dangling-css-url')).rejects.toThrow(
    /\[compose] the site has problems:\n {2}assets\/chrome-\S+\.css: url\(\.\/absent\.woff2\) names no file, as a path from the stylesheet/,
  );
});

test('a page with an island and without the script that starts it fails the build', async () => {
  await expect(buildFixture('island-without-starter')).rejects.toThrow(
    /\[compose] the site has problems:\n {2}\/: the island haunt can't start: the script that starts it isn't on the page/,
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
   font up there, Vite hashes and emits it, and the page links the
   stylesheet — store to page, off the artifact alone. The fixture's committed
   store/ plays the shared asset store's local mirror. */
test('a store asset reaches the page', async () => {
  const root = fixtureRoot('store-font');
  await buildSite(root, { assetStore: storeOf(root) });
  const siteDir = join(root, 'out', 'site');

  /* Reading the mirrored copy proves the stage half outright — and pins the
     size, because the rest means nothing if vite inlines the font: a file
     under assetsInlineLimit (4096 bytes, vite 8.0.16) becomes a data: URI in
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
   (internal/source/published-kind.ts). */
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

/* It's the address of a file in public/, and not of one beside the importer. */
test('an import of a file that is not in public/ fails the build, naming ref and importer', async () => {
  const root = await workingCopy('public-file');
  await editSitemap(root, "'/photo.png'", "'/foto.png'");
  await expect(buildSite(root)).rejects.toThrow(
    'dangling image ref: /foto.png from src/sitemap.tsx — tried public/foto.png and foto.png',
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

  await expect(preview({ root })).rejects.toThrow(
    /\[preview] no built site at .*out.site — run `npm run build` first/,
  );
});

test('a sitemap module without a Sitemap default export fails the build', async () => {
  await expect(buildFixture('sitemap-without-default')).rejects.toThrow(
    /\/src\/sitemap\.tsx must default-export a Sitemap: \{ pages, layout }/,
  );
});

/* No site can do this, because vite 8.0.16 writes a manifest row for every input that it's
   given, and stops at one that it can't resolve. What's caught is Hardkopy and Vite
   disagreeing about what a row is called, and asking for another input is the same to it. */
test("something that isn't in Vite's manifest is refused", async () => {
  const root = await workingCopy('public-file');
  const stylesheet = join(root, 'src', 'chrome.css');
  const compiled = await compile(root, join(root, 'out', 'compiled'), [stylesheet], '', []);
  expect(compiled.as(stylesheet).address).toMatch(/^\/assets\/chrome-[\w-]+\.css$/);
  expect(() => compiled.as(`${stylesheet}?stale`)).toThrow("[compile] not found in Vite's manifest: src/chrome.css?stale");
});

/* Write mode (design/goal.md's second authoring mode), read off one build of
   the prose fixture. */
test.describe('write mode', () => {
  let root: string;
  let html: string;

  test.beforeAll(async () => {
    root = await buildFixture('prose', { assetStore: storeOf(fixtureRoot('prose')) });
    html = await readFile(join(root, 'out', 'site', 'index.html'), 'utf8');
  });

  /* The data-md markers are stamped by the fixture's own components, so each
     match proves the construct routed through the site's vocabulary rather
     than some default rendering. */
  test("a .md file renders into the page through the site's vocabulary", () => {
    expect(html).toContain('<h1>Write mode</h1>');
    expect(html).toContain('<a data-md="link" href="https://commonmark.org/">CommonMark</a>');
    expect(html).toContain('<code data-md="inline-code">inline code</code>');
  });

  /* The ${} value is real JavaScript, evaluated before the tag runs; the
     template is indented in article.tsx, so the exact one-line paragraph also
     proves the dedent. */
  test('the md tag renders inline prose with the value spliced in', () => {
    expect(html).toContain('<p>Written against node 26, spliced mid-sentence.</p>');
  });

  /* The colours are a transform of the site's. A coloured token span is what
     distinguishes the loaded grammar from shiki's plaintext fallback, which emits the
     block in one unstyled span. */
  test('a fenced block is highlighted by the plugin that the site chose', () => {
    expect(html).toContain('<div data-md="code-block"><pre class="shiki');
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

  /* The type half of the .md import (internal/source/sidecar.ts): the mirror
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

/* A sidecar whose source is gone is deleted, not left behind to typecheck a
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

/* A do-not-index deploy declares disallow-all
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
    /robots content carries a Sitemap: line — it is derived: appended when canonicalBase is present/,
  );
});

test('empty robots content fails the build', async () => {
  await expect(buildFixture('linked', { robots: '\n' })).rejects.toThrow(
    /robots content is empty — omit the option instead/,
  );
});

/* minimal's public/robots.txt is the verbatim path; declared content beside
   it would have the build overwrite one with the other. */
test('declared robots beside a public robots.txt fails the build', async () => {
  await expect(buildFixture('minimal', { robots: 'User-agent: *\nDisallow:' })).rejects.toThrow(
    'public/robots.txt and the robots option have the same address, /robots.txt',
  );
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
    /feeds are declared but canonicalBase is not/,
  );
});

test('a feed with no entries fails the build', async () => {
  await expect(
    buildFixture('feed-empty', { canonicalBase: 'https://feed.example' }),
  ).rejects.toThrow(/feed \/feed\/site\.atom has no entries/);
});

test('a malformed entry date fails the build, naming entry and field', async () => {
  await expect(
    buildFixture('feed-bad-date', { canonicalBase: 'https://feed.example' }),
  ).rejects.toThrow(
    /feed \/feed\/site\.atom: entry "When\?" updated is not a date: March 1st/,
  );
});

test('a linkless entry without an id fails the build', async () => {
  await expect(
    buildFixture('feed-entry-without-id', { canonicalBase: 'https://feed.example' }),
  ).rejects.toThrow(/feed \/feed\/site\.atom: entry "Who am I\?" has no link and no id/);
});

test('an entry with neither link nor content fails the build', async () => {
  await expect(
    buildFixture('feed-entry-without-content', { canonicalBase: 'https://feed.example' }),
  ).rejects.toThrow(
    /feed \/feed\/site\.atom: entry "About what\?" has neither link nor content/,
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

  /* one/prose.md writes the same page three ways — file, rooted, rooted with
     a fragment — and every form lands on the page's route, because
     resolution goes file → page → route rather than rewriting strings. */
  test('md link forms all resolve to the target route', async () => {
    const html = await readFile(join(root, 'out', 'site', 'one.html'), 'utf8');
    const hrefs = [...html.matchAll(/<a href="([^"]*)"/g)].map((m) => m[1]);
    expect(hrefs).toEqual(['#top', '/two', '/two', '/two#details', 'https://example.com/']);
  });

  /* The typed TSX idiom: import the page's exported identity, ask routeTo.
     The raw-but-valid string href beside it is the audit's positive case. */
  test('routeTo resolves a page identity to its route', async () => {
    const html = await readFile(join(root, 'out', 'site', 'index.html'), 'utf8');
    expect(html).toContain('<a id="one-link" href="/one">');
    expect(html).toContain('<a id="two-link" href="/two">');
  });
});

test('routeTo on a module no page claims fails, naming the module', async () => {
  await expect(buildFixture('route-to-unknown')).rejects.toThrow(
    /\[prerender] \/: routeTo: file:\S+\/src\/helper\/thing\.tsx isn't a page in the sitemap/,
  );
});

/* The audit over emitted HTML — the net under the typed forms. Its miss
   message carries the leaf-first hint: the fixture's declared page is nested
   three dirs deep, and the dangling href names just the leaf. */
test('a dangling raw href fails the audit with the leaf-first hint', async () => {
  await expect(buildFixture('dangling-tsx-href')).rejects.toThrow(
    /\[compose] the site has problems:\n {2}\/: link \/tuning isn't on the site or in externalUrls — did you mean \/guide\/advanced\/tuning\?/,
  );
});

/* The places where a link is easy to miss: hast and parse5 keep what's inside
   these elements apart from the rest of the page, and an island's contents are
   written from text (internal/page/page-tree.ts). */
test('a dangling href fails the audit wherever it is on the page', async () => {
  const build = buildFixture('dangling-hidden-href');
  for (const place of ['noscript', 'island']) {
    await expect(build).rejects.toThrow(new RegExp(`link /in-${place} isn't on the site`));
  }
});

test('a duplicate id within one page fails the audit', async () => {
  await expect(buildFixture('duplicate-id')).rejects.toThrow(
    /\/: duplicate id "dup" — ids must be unique within a page/,
  );
});

/* Two things in one place (internal/site/clash.ts). One of them would replace the
   other without a word, so the error has to name both. */
test('two pages declaring one route fail, naming both', async () => {
  await expect(buildFixture('route-collision')).rejects.toThrow(
    'the page /collide (src/sitemap.tsx) and the page /collide (src/other/index.tsx) have the same address, /collide',
  );
});

test('two things that would be one file fail the build, with one line for each problem', async () => {
  const refusal = await buildFixture('clash', { canonicalBase: 'https://clash.example' }).then(
    () => 'nothing was refused',
    (err: Error) => err.message,
  );
  expect(refusal.split('\n')).toEqual([
    "two things can't be published in the same place — rename or remove one:",
    "  the page /About (src/about/index.ts) is the file About.html, and the page /about (src/about-us/index.ts) is the file about.html — Windows and macOS can't tell those names apart",
    "  the page /Team/a (src/team-a/index.ts) needs the folder Team/, and the page /team/b (src/team-b/index.ts) needs the folder team/ — Windows and macOS can't tell those names apart",
    '  the page /x (src/x/index.ts) is the file x.html, and the page /x.html/y (src/y/index.ts) needs the folder x.html/',
    "  the redirect from /caf\u00e9 to / is the file caf\u00e9.html, and the redirect from /cafe\u0301 to / is the file cafe\u0301.html — an accent is part of its letter in one name and a character of its own in the other, and macOS can't tell those names apart",
    '  the page /help (src/help/index.ts) is the file help.html, and public/help.html is the file help.html',
    "  public/sitemap.xml and the build's sitemap.xml have the same address, /sitemap.xml",
    '  public/404.html is the file 404.html, and the not-found page is the file 404.html',
  ]);
});

/* Every refusal happens while the last good site is still there, whichever step
   it comes from. The site before each of these is a file that only this test
   writes, so anything else in the folder afterwards came from the refused build. */
test('a refused build leaves the last good site as it was', async () => {
  const canonicalBase = 'https://refused.example';
  const refused: [string, SiteFacts][] = [
    ['route-collision', {}], // putting the site together
    ['dangling-css-url', {}], // its stylesheets
    ['route-to-unknown', {}], // rendering a page
    ['dangling-tsx-href', {}], // the links on its pages
    ['feed', {}], // what the build writes itself: a feed without a canonicalBase
    ['feed-bad-date', { canonicalBase }],
    ['linked', { robots: '\n' }],
  ];
  for (const [name, facts] of refused) {
    const siteDir = join(fixtureRoot(name), 'out', 'site');
    await rm(siteDir, { recursive: true, force: true });
    await mkdir(siteDir, { recursive: true });
    await writeFile(join(siteDir, 'index.html'), 'the last good site', 'utf8');

    await expect(buildFixture(name, facts), name).rejects.toThrow();
    expect(await readdir(siteDir), name).toEqual(['index.html']);
    expect(await readFile(join(siteDir, 'index.html'), 'utf8'), name).toBe('the last good site');
  }
});

/* The site is written in full before the last good one is touched. So a file that
   can't be copied is found in time, although nothing looks for one earlier. */
test("a file that can't be written leaves the last good site as it was", async () => {
  const outDir = join(await workingCopy('minimal'), 'out');
  const siteDir = join(outDir, 'site');
  await writeSite(siteDir, [{ file: 'index.html', content: { text: 'the last good site' } }]);

  const gone = join(outDir, 'gone.pdf');
  await expect(
    writeSite(siteDir, [
      { file: 'index.html', content: { text: 'the next site' } },
      { file: 'paper/gone.pdf', content: { copyOf: gone } },
    ]),
  ).rejects.toThrow(/^paper\/gone\.pdf can't be written: ENOENT.*gone\.pdf/);
  expect(await readFile(join(siteDir, 'index.html'), 'utf8')).toBe('the last good site');
  expect(await readdir(outDir)).toEqual(['site']);
});

/* It's odd, but nothing says that a site can't, and the image is one of the files
   that writing the site replaces. */
test('an image can be imported from the last good site', async () => {
  const root = await workingCopy('minimal');
  const siteDir = join(root, 'out', 'site');
  await writeFile(join(root, 'public', 'dot.svg'), '<svg xmlns="http://www.w3.org/2000/svg"/>', 'utf8');
  await buildSite(root);
  await editSitemap(root, "import type { ReactNode }", "import '../out/site/dot.svg';\nimport type { ReactNode }");
  await buildSite(root);
  expect(await readdir(join(siteDir, 'assets', 'image'))).toEqual([
    expect.stringMatching(/^dot-[0-9a-f]{8}\.svg$/),
  ]);
});

/* A file from public/ is part of the site like anything else, so its address is
   good wherever an address is. */
test('a page and a stylesheet can use a file from public/', async () => {
  const siteDir = join(await buildFixture('public-file'), 'out', 'site');
  const html = await readFile(join(siteDir, 'index.html'), 'utf8');
  expect(html).toContain('<a href="/logo.svg">');
  expect(html).toContain('<img alt="logo" src="/logo.svg">');
  expect(html).toContain('<img alt="photo" src="/photo.png">');

  const css = (await readdir(join(siteDir, 'assets'))).find((name) => name.endsWith('.css'));
  expect(await readFile(join(siteDir, 'assets', css!), 'utf8')).toContain('url(/logo.svg)');
  await access(join(siteDir, 'logo.svg'));
});

/* Not every server finds a file whose address needs an escape. An image can be called
   anything, because its published name is Hardkopy's own. */
test('an imported image is published under a name that an address can have', async () => {
  const root = await buildFixture('addresses');
  expect(await readdir(join(root, 'out', 'site', 'assets', 'image'))).toContainEqual(
    expect.stringMatching(/^100-1-\(new\)-[0-9a-f]{8}\.svg$/),
  );
});

test('a file in public/ with a name that an address cannot have fails the build', async () => {
  const root = await workingCopy('minimal');
  await mkdir(join(root, 'public', 'old docs'), { recursive: true });
  for (const name of ['invoice #12.pdf', '100%.txt', join('old docs', 'plan.txt')]) {
    await writeFile(join(root, 'public', name), 'x', 'utf8');
  }
  await expect(buildSite(root)).rejects.toThrow(
    [
      '— rename:',
      'public/100%.txt to public/100-.txt',
      'public/invoice #12.pdf to public/invoice-12.pdf',
      'public/old docs/plan.txt to public/old-docs/plan.txt',
    ].join('\n  '),
  );
});

/* Links in public/ are made here, on a copy, because git on Windows checks a
   committed one out as a text file. */
test.describe('a link in public/', () => {
  let root: string;
  let siteDir: string;
  /** 'junction' is the kind of link to a folder that anybody can make on Windows. */
  const link = (name: string, to: string, type: 'file' | 'junction'): Promise<void> =>
    symlink(join(root, to), join(root, 'public', name), type);

  test.beforeEach(async () => {
    root = await workingCopy('public-file');
    siteDir = join(root, 'out', 'site');
    await mkdir(join(root, 'elsewhere'));
    await writeFile(join(root, 'elsewhere', 'file.txt'), 'from elsewhere', 'utf8');
  });

  test('is published as the file or the folder that it leads to', async () => {
    await link('linked.txt', 'elsewhere/file.txt', 'file');
    await link('folder', 'elsewhere', 'junction');
    await buildSite(root);
    expect(await readFile(join(siteDir, 'linked.txt'), 'utf8')).toBe('from elsewhere');
    expect((await lstat(join(siteDir, 'linked.txt'))).isSymbolicLink()).toBe(false);
    expect(await readFile(join(siteDir, 'folder', 'file.txt'), 'utf8')).toBe('from elsewhere');
  });

  test('can be used by a page', async () => {
    await link('folder', 'elsewhere', 'junction');
    const sitemap = join(root, 'src', 'sitemap.tsx');
    const source = await readFile(sitemap, 'utf8');
    await writeFile(sitemap, source.replace('"/logo.svg"', '"/folder/file.txt"'), 'utf8');
    await buildSite(root);
    expect(await readFile(join(siteDir, 'index.html'), 'utf8')).toContain('href="/folder/file.txt"');
  });

  test('fails the build if it leads nowhere', async () => {
    await link('gone.txt', 'elsewhere/gone.txt', 'file');
    await expect(buildSite(root)).rejects.toThrow(/ENOENT.*public.gone\.txt/);
  });

  test('fails the build if public/ is one itself, and it leads nowhere', async () => {
    root = await workingCopy('minimal');
    await rm(join(root, 'public'), { recursive: true });
    await symlink(join(root, 'gone'), join(root, 'public'), 'junction');
    await expect(buildSite(root)).rejects.toThrow(/ENOENT.*public/);
  });
});

/* What a page declares is wrong before any page is rendered, so the page's own
   mistake isn't reached. */
test('a mistake in a feed or in robots.txt is found before a page is rendered', async () => {
  const root = await workingCopy('feed');
  await editSitemap(root, 'body: () => <h1>home</h1>', "body: () => { throw new Error('a page was rendered'); }");
  const canonicalBase = 'https://feed.example';
  await expect(buildSite(root, { canonicalBase })).rejects.toThrow('a page was rendered');

  await expect(buildSite(root)).rejects.toThrow(/feeds are declared but canonicalBase is not/);
  await expect(buildSite(root, { canonicalBase, robots: '\n' })).rejects.toThrow(/robots content is empty/);
  await editSitemap(root, "updated: '2026-04-01'", "updated: 'April 1st'");
  await expect(buildSite(root, { canonicalBase })).rejects.toThrow(/is not a date: April 1st/);
});

/* The build prints what became of everything that a site declares
   (internal/build/account.ts), so that nobody has to look for it in out/site/. */
test('a build prints where each thing is that the site declares', async () => {
  // Its lines about content types depend on what an earlier run left in out/.
  await prepareSite(fixtureRoot('prefixed'));
  const printed: string[] = [];
  const { log } = console;
  console.log = (line: string) => printed.push(line);
  try {
    await buildFixture('prefixed', { canonicalBase: 'https://site.example/docs' });
  } finally {
    console.log = log;
  }
  expect(printed.map((line) => line.replace(/-[\w-]{8}\.js/g, '-HASH.js').replace(/ +/g, ' ').trim())).toEqual([
    'images: 2 -> out/site/assets/image/',
    '/ -> out/site/index.html (js: 0, css: 1)',
    '/help -> out/site/help.html (js: 0, css: 1)',
    '/help/mail -> out/site/help/mail.html (js: 0, css: 1)',
    '/widget -> out/site/widget.html (js: 2, css: 1)',
    '/404 -> out/site/404.html (notFound) (js: 0, css: 1)',
    '/old-help -> out/site/old-help.html (redirect -> /help)',
    '/sitemap.xml -> out/site/sitemap.xml',
    '/feed.atom -> out/site/feed.atom',
    'Built 4 pages. Scripts: /docs/assets/load-more-HASH.js, /docs/assets/island-starter-HASH.js',
  ]);
});

/* Every path that a site declares is written in one way (internal/site/address.ts). One with an
   escape would never be found, and one with '..' would be a file somewhere else. */
test("a declared path that can't be an address is refused, saying what to write", async () => {
  const canonicalBase = 'https://feed.example';
  for (const [name, plain, odd, message] of [
    ['feed', "route: '/second'", "route: '/caf%C3%A9'", "page src/second/index.tsx: /caf%C3%A9 can't be an address of the site — write /café."],
    ['feed', "route: '/second'", "route: '/a b'", "page src/second/index.tsx: /a b can't be an address of the site — write /a-b."],
    ['feed', "route: '/second'", "route: '/../second'", "page src/second/index.tsx: /../second can't be an address of the site — write /second."],
    ['feed', "path: '/feed/site.atom'", "path: '/feed/'", `the feed "Feed fixture": /feed/ can't be an address of the site — write /feed.`],
    ['feed', "path: '/feed/site.atom'", "path: 'site.atom'", `the feed "Feed fixture": site.atom can't be an address of the site — write /site.atom.`],
    ['redirects', "from: '/old-place'", "from: '/old?x=1'", "redirect /old?x=1 -> /new-place: /old?x=1 can't be an address of the site — write /old-x=1."],
  ] as const) {
    const root = await workingCopy(name);
    await editSitemap(root, plain, odd);
    await expect(buildSite(root, { canonicalBase })).rejects.toThrow(message);
  }
});

/* The declared routes' own refusals (internal/site/routes.ts): a misdeclared page
   stops the build before any page renders. */

test('a page without a route fails, naming its file and what to write', async () => {
  await expect(buildFixture('missing-route')).rejects.toThrow(
    "page src/thing/index.tsx has no route — write one in the sitemap, such as route: '/pricing', " +
      "or work it out there from the file's name with withRoutesFromFiles (hardkopy/declaration/routes-from-files)",
  );
});

/* Redirects: target-checked with the routes, emitted as byte-pinned stubs, absent
   from sitemap.xml. */
test('a redirect to an undeclared route fails', async () => {
  await expect(buildFixture('redirect-dangling-to')).rejects.toThrow(
    /redirect \/old -> \/nowhere: \/nowhere is not a declared route/,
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
   it can have an island like any other page. */
test('a declared notFound page emits 404.html outside sitemap.xml', async () => {
  const root = await buildFixture('not-found', { canonicalBase: 'https://nf.example' });
  const html = await readFile(join(root, 'out', 'site', '404.html'), 'utf8');
  expect(html).toContain('404 fixture page');
  expect(html).toContain('data-island="findMissing"');
  expect(html).toMatch(/<script type="module" src="\/assets\/[^"]+\.js"><\/script>/);
  const xml = await readFile(join(root, 'out', 'site', 'sitemap.xml'), 'utf8');
  expect(xml).not.toContain('404');
});

test('an md link naming an image is refused, pointing at the embed form', async () => {
  await expect(buildFixture('md-link-to-image')).rejects.toThrow(
    /\/: md link \(\.\/photo\.png\) in src\/prose\.md: src\/photo\.png is an image — show it with !\[]\(\), or put it in public\/ and link to it there/,
  );
});

/* Markdown names a file in public/ by its path, and gets its address. The file can be of any
   kind, also for an image. */
test('markdown shows and links to files in public/, and is refused if one is not there', async () => {
  const root = await workingCopy('md-link-to-image');
  const prose = join(root, 'src', 'prose.md');
  await mkdir(join(root, 'public', 'old'), { recursive: true });
  for (const file of ['cup.webp', 'old/data.json']) await writeFile(join(root, 'public', file), 'x', 'utf8');

  await writeFile(prose, '![cup](../public/cup.webp) [data](../public/old/data.json#part)', 'utf8');
  await buildSite(root);
  const html = await readFile(join(root, 'out', 'site', 'index.html'), 'utf8');
  expect(html).toContain('<img src="/cup.webp" alt="cup">');
  expect(html).toContain('href="/old/data.json#part"');

  await writeFile(prose, '[data](../public/old/dato.json)', 'utf8');
  await expect(buildSite(root)).rejects.toThrow(
    /md link \(\.\.\/public\/old\/dato\.json\) in src\/prose\.md: there's no file at public\/old\/dato\.json\n +at src\/prose\.md:1/,
  );
  await writeFile(prose, '![cup](../public/cop.webp)', 'utf8');
  await expect(buildSite(root)).rejects.toThrow(
    "src/prose.md imports ../public/cop.webp, and there's no file at public/cop.webp",
  );
});

test('a route from a file is checked like one that is typed', async () => {
  await expect(buildFixture('derived-route-shape')).rejects.toThrow(
    "page src/bad name/index.tsx: /bad name can't be an address of the site — write /bad-name.",
  );
});

test('a page row without src is refused, naming the fix', async () => {
  const refusal = 'has no src — every page module exports its identity: export const src = import.meta;';
  await expect(buildFixture('missing-src')).rejects.toThrow(`page / ${refusal}`);

  // Also when the site works its routes out from the src that isn't there.
  const root = await workingCopy('derived-route-shape');
  await editSitemap(root, 'src: badSrc, ', '');
  await expect(buildSite(root)).rejects.toThrow(`page #0 ${refusal}`);
});

test('a not-found page without src is refused, naming the fix', async () => {
  const root = await workingCopy('not-found');
  await editSitemap(root, 'notFound: {\n    src: import.meta,', 'notFound: {');
  await expect(buildSite(root)).rejects.toThrow(
    'the not-found page has no src — every page module exports its identity: export const src = import.meta;',
  );
});

/* The md template's passing case, beside its refusal above: a rooted link in
   a template resolves, and CommonMark's link title survives the vocabulary. */
test('a template link resolves with its title intact', async () => {
  const root = await buildFixture('linked');
  const html = await readFile(join(root, 'out', 'site', 'index.html'), 'utf8');
  expect(html).toContain('<a href="/two" title="the second page">two</a>');
});
