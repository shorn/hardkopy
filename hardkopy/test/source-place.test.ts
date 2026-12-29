/* What an error says about where a mistake is, on the site in fixture/source-place. All but
   the last are contract family (doc/code/testing.md): the message is the claim.

   Each test puts a mistake in a copy of the site. The place that it expects is the line that
   now has a text of the mistake, so the test and the code can't share a wrong idea of it. */
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { buildSite, workingCopy } from './fixture.ts';
import { startDev } from './server.ts';

const canonicalBase = 'https://site.example';
/** Where the site's TSX has room for a mistake. */
const HERE = '{/* put here */}';
const nowhere = "isn't on the site or in externalUrls";

/** For each file, a text in it and what goes in its place. */
type Edits = Record<string, readonly [from: string, to: string]>;

interface Refusal {
  root: string;
  error: Error;
  /** The lines of the message, without the spaces in front. */
  lines: string[];
  /** The file and line that has a text, as an error should give it. */
  lineOf: (file: string, text: string) => Promise<string>;
}

/** `imports` go at the top of a file. */
async function refusalWith(edits: Edits, imports: Record<string, string> = {}): Promise<Refusal> {
  const root = await workingCopy('source-place');
  for (const [file, [from, to]] of Object.entries(edits)) {
    const path = join(root, file);
    const source = await readFile(path, 'utf8');
    if (!source.includes(from)) throw new Error(`${file} doesn't have this in it: ${from}`);
    // A function, because '$' means something in a text.
    await writeFile(path, `${imports[file] ?? ''}${source.replace(from, () => to)}`, 'utf8');
  }
  const error = await buildSite(root, { canonicalBase }).then(
    () => new Error('nothing was refused'),
    (err: Error) => err,
  );
  const lineOf = async (file: string, text: string): Promise<string> => {
    const at = (await readFile(join(root, file), 'utf8')).split('\n').findIndex((line) => line.includes(text));
    if (at === -1) throw new Error(`${file} doesn't have this in it: ${text}`);
    return `${file}:${at + 1}`;
  };
  return { root, error, lines: error.message.split('\n').map((line) => line.trim()), lineOf };
}

test('the site builds as it is', async () => {
  await buildSite(await workingCopy('source-place'), { canonicalBase });
});

test("an error that a page's own code throws has the page, and the line in the source", async () => {
  const { root, error, lineOf } = await refusalWith({
    'src/component/Card.tsx': ['    A card', "    {(() => {\n      throw new Error('a mistake');\n    })()}"],
  });
  expect(error.message).toBe('[prerender] /: a mistake');
  expect(error.stack).toContain(`${join(root, await lineOf('src/component/Card.tsx', 'a mistake'))}:`);
});

test("a % that isn't part of an escape in a url() is refused where it is", async () => {
  const { error, lineOf } = await refusalWith({ 'src/site.css': ['/dot.svg', './100%.svg'] });
  expect(error.message).toContain(
    `${await lineOf('src/site.css', '100%')}: url(./100%.svg) has a % that isn't part of an escape such as %20 — write %25 for a %`,
  );
});

/* The message has the page, and the line below it has the place. */
test.describe('a mistake is known to be on the line that has it', () => {
  test('an address in TSX, however far below its tag', async () => {
    const { lines, lineOf } = await refusalWith({
      'src/home.tsx': [HERE, '<a\n      className="x"\n      title="y"\n      href="/typo"\n    >x</a>'],
    });
    expect(lines.slice(1)).toEqual([`/: link /typo ${nowhere}`, `at ${await lineOf('src/home.tsx', '/typo')}`]);
  });

  test('an address in a style, a srcset and the layout, which is on every page', async () => {
    const { lines, lineOf } = await refusalWith({
      'src/home.tsx': [HERE, `<p style={{ background: "url('/a.png')" }} />\n    <img srcSet="/dot.svg 1x, /b.png 2x" alt="" />`],
      'src/sitemap.tsx': [HERE, '<img src="/c.png" alt="" />'],
    });
    const noFile = `${nowhere} — there's no such file in public/`;
    expect(lines.slice(1).sort()).toEqual(
      [
        `/: /a.png in the style of <p> ${noFile}`,
        `at ${await lineOf('src/home.tsx', '/a.png')}`,
        `/: /b.png in the srcSet of <img> ${noFile}`,
        `at ${await lineOf('src/home.tsx', '/b.png')}`,
        `/, /other: /c.png in the src of <img> ${noFile}`,
        `at ${await lineOf('src/sitemap.tsx', '/c.png')}`,
      ].sort(),
    );
  });

  test('a link in markdown and in an md template, and one to a file', async () => {
    const { lines, lineOf } = await refusalWith({
      'src/prose.md': ['[a link](./other.tsx)', '[a](/typo-1) and\n[b](./typo-2.tsx)'],
      'src/home.tsx': ['(/other)', '(/typo-3)'],
    });
    expect(lines).toContain(`at ${await lineOf('src/prose.md', '/typo-1')}`);
    expect(lines).toContain(`at ${await lineOf('src/prose.md', '/typo-2')}`);
    expect(lines).toContain(`at ${await lineOf('src/home.tsx', '/typo-3')}`);
    expect(lines.filter((line) => line.startsWith('at '))).toHaveLength(3);
  });

  /* Until now only the last of them was reported, and the next build had the other. */
  test('every place that has the same mistake', async () => {
    const { lines, lineOf } = await refusalWith({
      'src/home.tsx': [HERE, '<img src="/gone.svg" alt="" />'],
      'src/prose.md': ['./other.tsx', '/gone.svg'],
    });
    expect(lines.slice(2).sort()).toEqual(
      [`at ${await lineOf('src/home.tsx', '/gone.svg')}`, `at ${await lineOf('src/prose.md', '/gone.svg')}`].sort(),
    );
  });

  test('a url() in a stylesheet, one that another imports, and not in a comment', async () => {
    const { lines, lineOf } = await refusalWith({
      'src/site.css': ["url('/dot.svg')", "url('./gone-1.png')"],
      'src/part.css': ["main {\n  background: url('/dot.svg')", "/* url('./gone-2.png') */\nmain {\n  background: url( './gone-2.png' )"],
    });
    expect(lines).toContain(`at ${await lineOf('src/site.css', 'gone-1')}`);
    expect(lines).toContain(`at ${await lineOf('src/part.css', 'url( ')}`);
    expect(lines.filter((line) => line.startsWith('at '))).toHaveLength(2);
  });

  test('two elements with one id', async () => {
    const { lines, lineOf } = await refusalWith({
      'src/home.tsx': [HERE, '<p title="cta">x</p>\n    <h2 id="cta">x</h2>'],
      'src/component/Card.tsx': ['className="card"', 'id="cta"'],
    });
    expect(lines.slice(1)).toEqual([
      '/: duplicate id "cta" — ids must be unique within a page',
      `at ${await lineOf('src/home.tsx', 'id="cta"')}`,
      `at ${await lineOf('src/component/Card.tsx', 'id="cta"')}`,
    ]);
  });

  test('an island without its starter', async () => {
    const { lines, lineOf } = await refusalWith({
      'src/other.tsx': [HERE, '<p>text</p>\n    <Island startedBy={islandStarter} on={visible} runInBrowser={haunt} />'],
    }, {
      'src/other.tsx':
        "import { Island } from '#hardkopy/build-library/island.tsx';\n" +
        "import { islandStarter, visible } from '#hardkopy/browser/island-starter.ts';\nimport { haunt } from './haunt.ts';\n",
    });
    expect(lines.slice(2)).toEqual([`at ${await lineOf('src/other.tsx', '<Island')}`]);
  });

  test("what a site's own check found", async () => {
    const { lines, lineOf } = await refusalWith({
      'src/sitemap.tsx': ['  layout,', "  layout,\n  checks: [eachElement('h2', () => 'is not allowed')],"],
      'src/home.tsx': [HERE, '<h2>x</h2>'],
    }, { 'src/sitemap.tsx': "import { eachElement } from '#hardkopy/declaration/transform.tsx';\n" });
    expect(lines.slice(1)).toEqual(['/: <h2> is not allowed', `at ${await lineOf('src/home.tsx', '<h2>')}`]);
  });
});

test.describe("a place that isn't the mistake says what it is, and a guess is marked", () => {
  /** The place, and the line of source that's shown beside it. */
  const shown = async ({ root, lineOf }: Refusal, file: string, text: string): Promise<string> => {
    const place = await lineOf(file, text);
    const line = (await readFile(join(root, file), 'utf8')).split('\n')[Number(place.split(':')[1]) - 1]!;
    return `${place}   ${line.trim()}`;
  };

  test('an address that a component is given', async () => {
    const refusal = await refusalWith({ 'src/home.tsx': ['<Link to="/other" />', '<Link to="/typo" />'] });
    expect(refusal.lines.slice(1)).toEqual([
      `/: link /typo ${nowhere}`,
      `the <a> is at ${await refusal.lineOf('src/component/Link.tsx', '<a')}`,
      'probably from:',
      await shown(refusal, 'src/home.tsx', '/typo'),
    ]);
  });

  test('an address in another file has where it was passed in, and a guess', async () => {
    const refusal = await refusalWith({ 'src/data.ts': ["address: '/other'", "address: '/typo'"] });
    expect(refusal.lines.slice(1)).toEqual([
      `/: link /typo ${nowhere}`,
      `the <a> is at ${await refusal.lineOf('src/component/Link.tsx', '<a')}`,
      `passed in at ${await shown(refusal, 'src/home.tsx', 'data.address')}`,
      'probably from:',
      await shown(refusal, 'src/data.ts', '/typo'),
    ]);
  });

  test('an address that code puts together only has where it was passed in', async () => {
    const refusal = await refusalWith({ 'src/home.tsx': ['data.address', "data.base + '-' + data.end"] });
    expect(refusal.lines.slice(1)).toEqual([
      `/: link /oth-er ${nowhere} — did you mean /other?`,
      `the <a> is at ${await refusal.lineOf('src/component/Link.tsx', '<a')}`,
      `passed in at ${await shown(refusal, 'src/home.tsx', 'data.base')}`,
    ]);
  });

  test('an address in raw HTML', async () => {
    const refusal = await refusalWith({
      'src/home.tsx': [HERE, `<div dangerouslySetInnerHTML={{ __html: '<a href="/typo">x</a>' }} />`],
    });
    expect(refusal.lines.slice(2)).toEqual(['probably from:', await shown(refusal, 'src/home.tsx', '/typo')]);
  });

  test('a part of an address, but not one that is right by itself', async () => {
    const refusal = await refusalWith({
      'src/home.tsx': [HERE, "{['other', 'othr'].map((name) => <a key={name} href={`/${name}/other`}>{name}</a>)}"],
      'src/other.tsx': [HERE, '<a href="/other">x</a>'],
    });
    expect(refusal.lines.filter((line) => line.includes('href="/other"'))).toEqual([]);
    expect(refusal.lines.filter((line) => line.startsWith('src/home.tsx'))).toHaveLength(2);
  });

  test("a feed's link", async () => {
    const refusal = await refusalWith({
      'src/sitemap.tsx': [
        '  layout,',
        "  layout,\n  feeds: [{ path: '/f.atom', title: 'F', author: 'A', entries: [\n    { title: 'x', link: '/typo', updated: '2026-01-01' },\n  ] }],",
      ],
    });
    expect(refusal.lines.slice(2)).toEqual(['probably from:', await shown(refusal, 'src/sitemap.tsx', '/typo')]);
  });

  test('a text that many lines have says how many more there are', async () => {
    const refusal = await refusalWith({
      'src/data.ts': ["address: '/other',", [..."abcdef"].map((name) => `  ${name}: '/typo',`).join('\n') + "\n  address: '/typo',"],
    });
    expect(refusal.lines.at(-1)).toBe('and 4 more places that have it');
  });
});

test('an address that never gets onto a page is not refused', async () => {
  const { error } = await refusalWith({
    'src/home.tsx': [HERE, '{[<a key="1" href="/unused">x</a>].slice(1)}'],
  });
  expect(error.message).toBe('nothing was refused');
});

/* Dev runs for a long time, and TSX at the top of a module is only made when it's loaded. */
test('dev has the line that a mistake is on now, after the lines above it are gone', async () => {
  const root = await workingCopy('source-place');
  const file = join(root, 'src', 'other.tsx');
  const source = await readFile(file, 'utf8');
  const withMistake = `const wrong = <a href="/typo">x</a>;\n${source.replace(HERE, '{wrong}')}`;
  await writeFile(file, `\n\n\n\n${withMistake}`, 'utf8');
  const dev = await startDev(root, canonicalBase);
  try {
    const page = async (): Promise<string> => (await fetch(`${dev.url}/other`)).text();
    expect(await page()).toContain('src/other.tsx:5');
    await writeFile(file, withMistake, 'utf8');
    await expect.poll(page).toContain('src/other.tsx:1');
    expect(await page()).not.toContain('src/other.tsx:5');
  } finally {
    await dev.stop();
  }
});
