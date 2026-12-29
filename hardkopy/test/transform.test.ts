/* A site's own transforms and checks (declaration/transform.tsx), on the site in
   fixture/transform. The first half is contract family: what the build makes of them,
   and what it says when they're wrong. The second needs a browser or a dev server
   (doc/code/testing.md). */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { buildFixture, buildSite, editSitemap, problemsIn, workingCopy, type SiteFacts } from './fixture.ts';
import { startDev, startPreview, type FixtureServer } from './server.ts';

const canonicalBase = 'https://site.example';
const icon = '<span role="img" aria-label="(opens in a new tab)"></span>';

const pageOf = (root: string, file = 'index.html'): Promise<string> =>
  readFile(join(root, 'out', 'site', file), 'utf8');

/** What's in the first element of a page that matches. */
const contentsOf = (html: string, startTag: string, tag: string): string | undefined =>
  new RegExp(`${startTag}(.*?)</${tag}>`, 's').exec(html)?.[1];

/** A copy of the site with these lists in place of its own. `body` is TSX that's added to
    the home page. */
async function siteWith(lists: { transforms?: string; checks?: string }, more = '', body = ''): Promise<string> {
  const root = await workingCopy('transform');
  const home = join(root, 'src', 'home.tsx');
  const imports = "import { FunctionRenderedIsland } from '#hardkopy/build-library/function-rendered-island.tsx';\n";
  await writeFile(home, imports + (await readFile(home, 'utf8')).replace('<Prose />', `<Prose />${body}`), 'utf8');
  const source = `
    import { useId } from 'react';
    import type { Root } from 'hast';
    import { routeTo } from '#hardkopy/build-library/route.ts';
    import { eachElement, eachLink, openInNewTab, rehypePlugin, within } from '#hardkopy/declaration/transform.tsx';
    import { md } from './md-vocabulary.tsx';
    import { src as two } from './two.tsx';
    ${more}
    export const transforms = [${lists.transforms ?? ''}];
    export const checks = [${lists.checks ?? ''}];
  `;
  await writeFile(join(root, 'src', 'transform.tsx'), source, 'utf8');
  return root;
}

async function builtWith(
  transforms: string,
  more = '',
  { facts = { canonicalBase }, body = '' }: { facts?: SiteFacts; body?: string } = {},
): Promise<string> {
  const root = await siteWith({ transforms }, more, body);
  await buildSite(root, facts);
  return root;
}

/** The markup of an element that comes to the page as text. */
const asText = (html: string): string => `<div dangerouslySetInnerHTML={{ __html: ${JSON.stringify(html)} }} />`;

/** What a build prints. */
async function printed(run: () => Promise<unknown>): Promise<string[]> {
  const lines: string[] = [];
  const { log } = console;
  console.log = (line: string) => lines.push(line);
  try {
    await run();
  } finally {
    console.log = log;
  }
  return lines;
}

test.describe("the site's own transforms", () => {
  let html: string;
  let root: string;

  test.beforeAll(async () => {
    root = await buildFixture('transform', { canonicalBase });
    html = await pageOf(root);
  });

  /* The site's own pages are the ones at any of its addresses. */
  test('a link gets the title of the page that it leads to, and one to another website a new tab', () => {
    const link = (id: string): string | undefined => contentsOf(html, `<li id="${id}">`, 'li');
    expect(link('page')).toBe('<a title="Two" href="/two">a page</a>');
    expect(link('full')).toBe('<a title="Two" href="https://site.example/two">a page, in full</a>');
    expect(link('test-site')).toBe('<a title="Two" href="https://test.site.example/two">a page, on the test site</a>');
    expect(link('website')).toBe(
      `<a href="https://github.com/shorn" target="_blank" rel="noopener"><b>another</b> website${icon}</a>`,
    );
    expect(link('target')).toBe('<a href="https://github.com/shorn" target="_self">with a target</a>');
    expect(link('mail')).toBe('<a href="mailto:kopi@site.example">mail</a>');
    expect(link('download')).toBe('<a href="/note.txt" download="download">a file</a>');
  });

  test('a link is the same whether markdown, the layout or an island of plain HTML has it', () => {
    expect(contentsOf(html, '<nav><h2>Menu</h2>', 'nav')).toBe('<a title="Two" href="/two">Two</a>');
    expect(contentsOf(html, '<p>In markdown: ', 'p')).toBe(
      '<a title="Two" href="/two">a page</a> and ' +
        `<a href="https://commonmark.org" target="_blank" rel="noopener">a website${icon}</a>.`,
    );
    expect(contentsOf(html, '<div class="island" data-island="doNothing"[^>]*>', 'div')).toContain(icon);
  });

  /* A script can put what's in a <template> on the page. */
  test('a link in a <template> is changed, unless it is a placeholder', () => {
    expect(contentsOf(html, '<template>', 'template')).toBe(
      '<a href="{{url}}">a placeholder</a>' +
        `<a href="https://github.com/shorn" target="_blank" rel="noopener">for a script${icon}</a>`,
    );
  });

  /* It came to the page as text, and React would put an error in the place of its code. */
  test('a bookmarklet is left alone', () => {
    expect(html).toContain('<a id="bookmarklet" href="javascript:void(0)" onclick="go()">go</a>');
  });

  test('an element around the whole article keeps what is in it', () => {
    expect(html).toContain('<main class="changed"><h1>Home</h1>');
    expect(html).toContain('<table><tbody><tr><td>cell</td></tr></tbody></table>');
    expect(html).toContain('<defs><linearGradient id="fade" gradientUnits="userSpaceOnUse"></linearGradient></defs>');
    expect(html).toContain('<p>added</p></main>');
  });

  test('they run on the not-found page', async () => {
    expect(await pageOf(root, '404.html')).toContain('<main class="changed"><a href="#top">to the top</a><p>added</p></main>');
  });

  /* The author would look for the icon there in vain, so the build says it. */
  test("a build says what it couldn't change in an island that React rendered", async () => {
    const island = contentsOf(html, '<div class="island" data-island="hydrateCounter"[^>]*>', 'div');
    expect(island).toBe('<button type="button">count: <!-- -->41</button><a href="https://github.com/shorn">in an island</a>');
    const lines = await printed(() => buildFixture('transform', { canonicalBase }));
    expect(lines.filter((line) => line.includes("can't change"))).toEqual([
      `  /: transforms[0] (openInNewTab) can't change what's in the island "hydrateCounter", because its framework ` +
        "expects to find that in the browser as it rendered it — make the change in the island's own code",
    ]);
  });
});

test.describe('what a transform returns', () => {
  test('is put where the element was, whatever HTML has as rules for it', async () => {
    const root = await builtWith(`
      eachElement('html', (props) => <html {...props} data-theme="dark" />),
      eachElement('head', ({ children }) => <head>{children}<meta name="from" content="a transform" /></head>),
      eachElement('title', ({ children }) => <title>{\`\${children} & more\`}</title>),
      eachElement('body', (props) => <body {...props} className="wide" />),
      eachElement('img', (props) => <img {...props} width="4" />),
      eachElement('tr', (props) => <><tr {...props} /><tr><td>another</td></tr></>),
      eachElement('linearGradient', (props) => <linearGradient {...props} gradientUnits="objectBoundingBox" />),
    `);
    const html = await pageOf(root);
    expect(html).toContain('<html lang="en" data-theme="dark"><head><meta charset="utf-8">');
    expect(html).toContain('<title>Home &#x26; more</title><meta name="from" content="a transform"></head><body class="wide"><nav>');
    expect(html).toContain('</pre><img src="/dot.svg" alt="dot" width="4"><table>');
    expect(html).toContain('<tbody><tr><td>cell</td></tr><tr><td>another</td></tr></tbody>');
    expect(html).toContain('<svg viewBox="0 0 12 12"><defs><linearGradient id="fade" gradientUnits="objectBoundingBox"></linearGradient></defs><path');
  });

  test('can be nothing, which leaves the element as it is, or null, which takes it out', async () => {
    const html = await pageOf(
      await builtWith(`
        eachElement('li', ({ id }) => (id === 'page' ? undefined : null)),
        eachElement('table', () => {}),
      `),
    );
    expect(contentsOf(html, '<ul>', 'ul')).toBe('<li id="page"><a href="/two">a page</a></li>');
    expect(html).toContain('<table><tbody><tr><td>cell</td></tr></tbody></table>');
  });

  /* It's what most people write first. React writes nothing for a <title>, a <style> or a
     <script> whose text is in more than one part. */
  test('can have a text in several parts', async () => {
    const html = await pageOf(
      await builtWith(
        `
          eachElement('title', ({ children }, { route }) => (
            <><title>{children} | Pots{route === undefined && '!'}</title><meta name="n" content="1" /></>
          )),
          eachElement('style', ({ children }) => <><style>{children}{'b > i {}'}</style></>),
          eachElement('script', ({ children, type }) => type ? undefined : <script>{children}{'b && c()'}</script>),
        `,
        '',
        { body: asText('<style>a {}</style><script>a();</script><svg><title>a pot</title></svg>') },
      ),
    );
    expect(html).toContain('<title>Home | Pots</title><meta name="n" content="1">');
    expect(html).toContain('<style>a {}b > i {}</style><script>a();b && c()</script>');
    // This one is a label for a drawing, and not the title of the page.
    expect(html).toContain('<svg><title>a pot</title></svg>');
  });

  /* React leaves out or changes most of these. The first element is TSX, and the others
     can only come to a page as text. */
  test('keeps every attribute that it was given and left alone', async () => {
    const elements = {
      'tool-tip': '<tool-tip class="z" dataset="x" for="b" http-equiv="z" accept-charset="u">t</tool-tip>',
      td: '<table><tbody><tr><td align="left" nowrap>x</td></tr></tbody></table>',
      form: '<form action="javascript:go()"></form>',
      p: '<p style="color: red;color:color(display-p3 1 0 0)">x</p><p style="color">x</p><p hidden="until-found">x</p>',
      img: '<img alt="" ismap src="">',
      a: '<a href="javascript:go()" download="download" onclick="go()">x</a>',
      path: '<svg><path stroke-linecap="round" d="M0 0"></path></svg>',
    };
    const same = Object.keys(elements).map((tag) => `eachElement('${tag}', (props) => createElement('${tag}', props))`);
    const [tooltip, ...others] = Object.values(elements);
    const html = await pageOf(
      await builtWith(`...[${same.join()}]`, "import { createElement } from 'react';", {
        body: `<section>${tooltip}${asText(others.join(''))}</section>`,
      }),
    );
    expect(contentsOf(html, '<section>', 'section')).toBe(`${tooltip}<div>${others.join('')}</div>`);
  });

  test('can change an attribute, or take it out', async () => {
    const html = await pageOf(
      await builtWith(
        `
          eachElement('path', ({ strokeLinecap, ...props }) => <path {...props} id={strokeLinecap} />),
          eachElement('td', ({ align, title, ...props }) => <td {...props} title={align} />),
          eachElement('p', ({ style, ...props }) => <p {...props} style={{ ...style, margin: 0 }} />),
        `,
        '',
        {
          body: asText(
            '<svg><path stroke-linecap="round"></path></svg><p style="color: red;">x</p>' +
              '<table><tbody><tr><td align="left" title="x" nowrap>x</td></tr></tbody></table>',
          ),
        },
      ),
    );
    expect(html).toContain('<svg><path id="round"></path></svg>');
    expect(html).toContain('<p style="color:red;margin:0">x</p>');
    expect(html).toContain('<td title="left" nowrap>x</td>');
  });

  /* Each tool that draws a diagram as an SVG writes its texts as HTML in this element. */
  test('can be HTML inside a drawing', async () => {
    const drawing = (link: string): string =>
      `<svg><foreignObject width="9"><div>${link}</div></foreignObject><linearGradient id="x"></linearGradient></svg>`;
    const html = await pageOf(
      await builtWith("within('section', eachLink(({ props }) => <a {...props}><div>{props.children}</div></a>))", '', {
        body: `<section>${asText(drawing('<a href="/two"><b>x</b></a>'))}</section>`,
      }),
    );
    expect(contentsOf(html, '<section>', 'section')).toBe(
      `<div>${drawing('<a href="/two"><div><b>x</b></div></a>')}</div>`,
    );
  });

  test("can have the element's children in it more than once", async () => {
    const html = await pageOf(
      await builtWith(`
        eachElement('table', ({ children }) => <><table>{children}</table><table>{children}</table></>),
        eachElement('td', ({ children }) => <td>{children}!</td>),
      `),
    );
    const table = '<table><tbody><tr><td>cell!</td></tr></tbody></table>';
    expect(html).toContain(table + table);
  });

  test("doesn't stop what's inside the element from being changed too", async () => {
    const html = await pageOf(
      await builtWith(`eachElement('div', ({ children, ...props }) => <div {...props}><hr />{children}</div>)`, '', {
        body: '<section><div>a<div>b</div></div></section>',
      }),
    );
    expect(contentsOf(html, '<section>', 'section')).toBe('<div><hr>a<div><hr>b</div></div>');
  });

  /* The ids that useId makes are only different within one render, and each of these is
     one. The build would refuse an id that a page has twice. */
  test('can use what any other TSX on a page can', async () => {
    const html = await pageOf(
      await builtWith(
        `
          within('ul', eachLink(({ props: { children, ...props } }) => <a {...props}><Icon />{children}</a>)),
          eachElement('h1', (props) => <><h1 {...props} /><a href={routeTo(two)}>typed</a>{md\`[in markdown](/two)\`}</>),
        `,
        'const Icon = () => <svg aria-labelledby={useId()}><title id={useId()}>icon</title></svg>;',
      ),
    );
    expect(html).toContain('<h1>Home</h1><a href="/two">typed</a><p><a href="/two">in markdown</a></p>');
  });
});

test('each transform sees the page as the last one left it', async () => {
  const html = await pageOf(
    await builtWith(`
      eachElement('h1', () => <h2>One</h2>),
      eachElement('h2', ({ children }) => <h3>{children}, and two</h3>),
      (tree, page) => { tree.children.push({ type: 'comment', value: 'on ' + page.metadata.title }); },
    `),
  );
  expect(html).toContain('<h3>One, and two</h3>');
  expect(html).toMatch(/<\/html><!--on Home-->$/);
});

/* An author compares the host with the name of their own website. */
test('Link.url is the full address, on the not-found page and in a build without an address too', async () => {
  const showUrls = 'eachLink(({ url, props }) => <a {...props} data-url={url.href} />)';
  const urls = async (file: string, facts: SiteFacts): Promise<string[]> => {
    const root = await builtWith(showUrls, '', { facts });
    return [...(await pageOf(root, file)).matchAll(/data-url="([^"]*)"/g)].map((m) => m[1]!);
  };
  const testSite = 'https://test.site.example';
  expect((await urls('index.html', { canonicalBase: testSite })).slice(0, 4)).toEqual([
    `${testSite}/two`, `${testSite}/two`, 'https://site.example/two', `${testSite}/two`,
  ]);
  expect((await urls('index.html', {})).slice(0, 4)).toEqual([
    `${canonicalBase}/two`, `${canonicalBase}/two`, `${canonicalBase}/two`, `${testSite}/two`,
  ]);
  expect(await urls('404.html', {})).toEqual([`${canonicalBase}/two`, `${canonicalBase}/404#top`]);
});

test('a link to a site that gives no address of its own is still secure', async () => {
  const root = await siteWith({
    checks: `eachLink(({ url }) => (url.protocol === 'http:' ? 'should be https' : undefined))`,
  });
  await editSitemap(root, "siteUrls: ['https://site.example', 'https://test.site.example'],", '');
  await buildSite(root);
});

test('within runs once on everything that is in an element with the name', async () => {
  const html = await pageOf(
    await builtWith("within('section', eachElement('b', ({ children }) => <b>{children}!</b>))", '', {
      body: '<section><b>x</b></section><section><section><b>y</b></section></section><b>z</b>',
    }),
  );
  expect(html).toContain('<section><b>x!</b></section><section><section><b>y!</b></section></section><b>z</b>');
});

test('openInNewTab keeps the rel of a link', async () => {
  const body = '<a href="https://x.example" rel="nofollow">x</a>';
  expect(await pageOf(await builtWith('openInNewTab()', '', { body }))).toContain(
    '<a href="https://x.example" rel="nofollow" target="_blank">x</a>',
  );
});

/* Node loads a package, and with it a copy of Hardkopy that isn't the one that makes the
   page. */
test('a transform can come from a package', async () => {
  const root = await siteWith({ transforms: 'linkTo(two)' }, "import { linkTo } from 'from-npm';");
  const folder = join(root, 'node_modules', 'from-npm');
  await mkdir(folder, { recursive: true });
  await writeFile(join(folder, 'package.json'), '{ "name": "from-npm", "type": "module", "main": "index.js" }', 'utf8');
  await writeFile(
    join(folder, 'index.js'),
    `
      import { routeTo } from '../../../../../build-library/route.ts';
      export const linkTo = (src) => (tree) => {
        tree.children.push({ type: 'comment', value: routeTo(src) });
      };
    `,
    'utf8',
  );
  await buildSite(root, { canonicalBase });
  expect(await pageOf(root)).toMatch(/<!--\/two-->$/);
});

/* Three plugins, written as the ones on npm are. contract.test.ts has a real one. */
const plugins = `
  const waits = (word: string) => async (tree: Root) => {
    await new Promise((r) => setTimeout(r, 5));
    tree.children.unshift({ type: 'comment', value: word });
  };
  const returnsAnotherTree = () => (tree: Root): Root => ({ type: 'root', children: tree.children.slice(0, 1) });
  const warns = () => (_tree: Root, file: { message: (text: string, options: { cause: Error }) => void; info: (text: string) => void }) => {
    file.message('that formula is wrong', { cause: new Error('no such letter') });
    file.info('that took a while');
  };
`;

test.describe('a rehype plugin', () => {
  test('can take its time, and can return another tree', async () => {
    const html = await pageOf(
      await builtWith(`rehypePlugin(waits, 'first'), within('main', rehypePlugin(returnsAnotherTree))`, plugins),
    );
    expect(html).toMatch(/^<!--first--><!doctype html>/);
    expect(html).toContain('<nav><h2>Menu</h2><a href="/two">Two</a></nav><main><h1>Home</h1></main>');
  });

  test('stops the build with a warning, and not with a piece of information', async () => {
    await expect(builtWith('rehypePlugin(warns)', plugins)).rejects.toThrow(
      /\[compose] the site has problems:\n {2}\/, \/two, \/404: rehypePlugin\(warns\): that formula is wrong: no such letter$/,
    );
  });

  /* The page would have it, and nothing would have looked at the link. */
  test('stops the build if it leaves HTML as a text', async () => {
    const addsText = "rehypePlugin(() => (tree) => { tree.children.push({ type: 'raw', value: '<a href=\"/tow\">x</a>' }); })";
    await expect(builtWith(addsText)).rejects.toThrow(
      '[compose] the site has problems:\n  /, /two, /404: a transform left this HTML as a text, so it can\'t be ' +
        'checked: <a href="/tow">x</a> — read it with rehypePlugin(rehypeRaw)',
    );
  });
});

test.describe('an error in a transform', () => {
  for (const [name, functions, message, list = 'transforms'] of [
    [
      'in one for each link', `openInNewTab(), within('p', eachLink(({ leadsTo, props }) => <a title={leadsTo.metadata.title} {...props} />))`,
      "[prerender] transforms[1] (within('p', eachLink)) failed on /: md link (https://commonmark.org) in src/prose.md: Cannot read properties of undefined (reading 'metadata')",
    ],
    [
      'in a component that one uses', `eachElement('img', (props) => <Broken {...props} />)`,
      `[prerender] transforms[0] (eachElement('img')) failed on /: <img src="/dot.svg" alt="dot">: no such thing`,
    ],
    ['in one for the whole page', 'wholePage', '[prerender] transforms[0] (wholePage) failed on /: no such thing'],
    ['in a plugin', 'rehypePlugin(plugin)', '[prerender] transforms[0] (rehypePlugin(plugin)) failed on /: no such thing'],
    [
      'with a long attribute', `eachElement('hr', () => fail())`,
      `<hr title="${'x'.repeat(60)}…">: no such thing`,
    ],
    [
      'on an island', `eachElement('div', (props) => 'data-island' in props ? fail() : undefined)`,
      '<div class="island" data-island="hydrateCounter" data-on="pageScriptStart" data-starter="',
    ],
    ...['transforms', 'checks'].map((list) => [
      `because a function in ${list} isn't called`, "within('main', openInNewTab)",
      `[prerender] ${list}[0] (within('main', openInNewTab)) failed on /: it returned a function, so it's one that ` +
        "makes others — call it, as in openInNewTab(), or give it to rehypePlugin if it's a rehype plugin",
      list,
    ]),
    ...[["'text'", '"<table> text"'], ['1', '1'], ['false', 'false'], ['[<b />]', 'TSX']].map(([value, shown]) => [
      `because it returns ${value}`, `within('main', eachElement('table', () => ${value}))`,
      `[prerender] transforms[0] (within('main', eachElement('table'))) failed on /: it returned ${shown}, and a ` +
        'transform returns nothing. A function for eachLink or eachElement returns one piece of TSX, null or nothing',
    ]),
    ...[['<b />', 'TSX'], ['null', 'null'], ['false', 'false']].map(([value, shown]) => [
      `because a check returns ${value}`, `eachElement('table', () => ${value})`,
      `[prerender] checks[0] (eachElement('table')) failed on /: it returned ${shown}, and a check returns text or ` +
        'nothing. If it changes the page, it goes in transforms',
      'checks',
    ]),
  ] as [name: string, functions: string, message: string, list?: 'checks'][]) {
    test(`${name} says which one it is, and where`, async () => {
      const more = `
        const fail = () => { throw new Error('no such thing'); };
        const Broken = (_props: object) => fail();
        const wholePage = async () => fail();
        const plugin = () => fail;
      `;
      const root = await siteWith({ [list]: functions }, more, `<hr title="${'x'.repeat(99)}" />`);
      await expect(buildSite(root, { canonicalBase })).rejects.toThrow(message);
    });
  }

  /* Node prints a cause that's undefined too, so it can't be there without one. */
  test('keeps its cause, if it has one', async () => {
    const fails = (options: string): string => `() => { throw new Error('no such thing'${options}); }`;
    await expect(builtWith(fails(", { cause: 'it was sold' }"))).rejects.toMatchObject({ cause: 'it was sold' });
    await expect(builtWith(fails(''))).rejects.not.toHaveProperty('cause');
  });
});

/* The browser shows it if the framework doesn't find what it rendered, but the build
   has to say so first. */
test.describe("an island's contents stay as they were rendered", () => {
  const islands = `
    <FunctionRenderedIsland startedBy={islandStarter} on={pageScriptStart} renderInBuild={() => '<p style="color: red;" title="t"  id="p">x</p>'} runInBrowser={doNothing} />
    <FunctionRenderedIsland startedBy={islandStarter} on={pageScriptStart} renderInBuild={() => ''} runInBrowser={doNothing} />
  `;
  const more = `
    import type { Element, Text } from 'hast';
    const textsIn = ({ children }: Root | Element): Text[] =>
      children.flatMap((child) => (child.type === 'text' ? child : child.type === 'element' ? textsIn(child) : []));
    // What a plugin such as rehype-raw returns: the same page, in objects of its own.
    const makesNodes = () => (tree: Root): Root => JSON.parse(JSON.stringify(tree));
  `;
  const pageWith = async (transforms: string): Promise<{ html: string; said: string[] }> => {
    const root = await siteWith({ transforms }, more, islands);
    const lines = await printed(() => buildSite(root, { canonicalBase }));
    const said = lines.flatMap((line) => /^ {2}\/: (.*) can't change what's in the island ("\w+")/.exec(line)?.slice(1).join() ?? []);
    return { html: await pageOf(root), said };
  };
  const contents = (html: string): string[] =>
    [...html.matchAll(/<div class="island" [^>]*>(.*?)<\/div>/gs)].map((m) => m[1]!);
  let before: string;

  test.beforeAll(async () => {
    before = (await pageWith('')).html;
    expect(contents(before).slice(0, 2)).toEqual(['<p style="color: red;" title="t"  id="p">x</p>', '']);
  });

  test('by a transform that changes the container', async () => {
    const { html, said } = await pageWith(`eachElement('div', (props) => <div {...props} title="changed" />)`);
    expect(said).toEqual([]);
    expect(contents(html)).toEqual(contents(before));
    expect(html).toMatch(/<div class="island" data-island="doNothing" [^>]* title="changed"><p style="color: red;"/);
  });

  for (const [what, transforms, said] of [
    ['makes new nodes', 'rehypePlugin(makesNodes)', []],
    ['writes the same elements again', `eachElement('p', ({ id, ...props }) => <p id={id} {...props} />)`, []],
    [
      'changes the text', 'function shout(tree) { for (const text of textsIn(tree)) text.value = text.value.toUpperCase(); }',
      ['transforms[0] (shout),"doNothing"', 'transforms[0] (shout),"hydrateCounter"'],
    ],
    [
      'puts something around them',
      `rehypePlugin(makesNodes), within('main', eachElement('div', ({ children, ...props }) => <div {...props}><hr />{children}</div>))`,
      [`transforms[1] (within('main', eachElement('div'))),"doNothing"`, `transforms[1] (within('main', eachElement('div'))),"hydrateCounter"`],
    ],
    [
      'leaves them out', `eachElement('div', ({ children, ...props }) => <div {...props} />)`,
      [`transforms[0] (eachElement('div')),"doNothing"`, `transforms[0] (eachElement('div')),"hydrateCounter"`],
    ],
  ] as const) {
    test(`by a transform that ${what}`, async () => {
      const page = await pageWith(transforms);
      expect(page.said).toEqual(said);
      // The last is ordinary HTML, which a transform can change.
      expect(contents(page.html).slice(0, -1)).toEqual(contents(before).slice(0, -1));
    });
  }
});

test.describe('checks', () => {
  const refusalOf = async (lists: { transforms?: string; checks?: string }, edit?: (root: string) => Promise<void>) => {
    const root = await siteWith(lists);
    await edit?.(root);
    return buildSite(root, { canonicalBase }).then(
      () => ['nothing was refused'],
      (err: Error) => problemsIn(err.message),
    );
  };

  /* Two of the links are on both pages, and each problem is still there once. */
  test("a site's own problems are in one report with Hardkopy's", async () => {
    const problems = await refusalOf(
      {
        checks: `
          eachLink(({ url }) => (url.host === 'commonmark.org' ? 'should be to spec.commonmark.org' : undefined)),
          eachElement('img', ({ alt, width }) => [...(width ? [] : ['has no width']), ...(alt === 'dot' ? ['has a bad alt'] : [])]),
          (tree, page) => (page.route === undefined ? undefined : \`the title "\${page.metadata.title}" is too short\`),
          (tree) => tree.children.length === 2 ? 'every page is wrong' : undefined,
        `,
      },
      async (root) => {
        const prose = join(root, 'src', 'prose.md');
        await writeFile(prose, `${await readFile(prose, 'utf8')}\n[broken](/tow)\n`, 'utf8');
      },
    );
    expect(problems).toEqual([
      '[compose] the site has problems:',
      "  /: md link (/tow) in src/prose.md isn't on the site or in externalUrls — did you mean /two?",
      '  /: md link (https://commonmark.org) in src/prose.md should be to spec.commonmark.org',
      '  /: <img src="/dot.svg" alt="dot"> has no width',
      '  /: <img src="/dot.svg" alt="dot"> has a bad alt',
      '  /: the title "Home" is too short',
      '  /, /two, /404: every page is wrong',
      '  /two: the title "Two" is too short',
    ]);
  });

  test('within gives the problems of each part', async () => {
    const problems = await refusalOf({
      checks: `within('li', eachLink(({ props }) => (props.target ? 'has a target' : props.download ? 'is a file' : undefined)))`,
    });
    expect(problems.slice(1)).toEqual(['  /: link https://github.com/shorn has a target', '  /: link /note.txt is a file']);
  });

  test('an error in one says which one it is, and where', async () => {
    expect((await refusalOf({ checks: `eachElement('h1', ({ title }) => title.trim())` }))[0]).toBe(
      "[prerender] checks[0] (eachElement('h1')) failed on /: <h1>: Cannot read properties of undefined (reading 'trim')",
    );
  });

  test('what a transform did is checked', async () => {
    const problems = await refusalOf({
      checks: `eachElement('h1', ({ id }) => (id === 'top' ? 'has the id top' : undefined))`,
      transforms: `
        eachElement('h1', (props) => <><h1 {...props} id="top" /><a href="/added">added</a></>),
        within('p', eachLink(({ props, leadsTo }) => leadsTo && <a {...props} href={'/en' + leadsTo.route} />)),
        eachLink(({ url, props }) => <a {...props} href={url.host === 'commonmark.org' ? 'https:/spec' : props.href} />),
      `,
    });
    expect(problems).toEqual([
      '[compose] the site has problems:',
      "  /, /two: link /added isn't on the site or in externalUrls",
      "  /: link /en/two isn't on the site or in externalUrls — did you mean /two?",
      "  /: link https:/spec isn't a full address — write https://spec",
      '  /, /two: <h1 id="top"> has the id top',
    ]);
  });
});

/* Only a browser shows whether React finds its island as it left it. */
for (const [name, start] of Object.entries({
  'a built page': async (root: string) => {
    await buildSite(root, { canonicalBase });
    return startPreview(root);
  },
  'a page in dev': (root: string) => startDev(root, canonicalBase),
})) {
  test(`${name} has working islands, whatever the transforms did around and in them`, async ({ page }) => {
    const root = await siteWith(
      {
        transforms: `
          rehypePlugin(makesNodes),
          openInNewTab(<span role="img" aria-label="(opens in a new tab)" />),
          eachElement('div', ({ children, ...props }) => <div {...props}><section>{children}</section></div>),
          eachElement('main', (props) => <main {...props} className="changed" />),
        `,
      },
      'const makesNodes = () => (tree: Root): Root => JSON.parse(JSON.stringify(tree));',
    );
    const server = await start(root);
    try {
      const mismatches: string[] = [];
      page.on('console', (message) => {
        if (/hydrat/i.test(message.text())) mismatches.push(message.text());
      });
      await page.goto(server.url);
      const button = page.locator('main.changed [data-island="hydrateCounter"] button');
      await expect(async () => {
        await button.click();
        await expect(button).toHaveText(/count: 4[2-9]/, { timeout: 200 });
      }).toPass();
      expect(mismatches).toEqual([]);
      await expect(page.getByRole('link', { name: /^another website ?\(opens in a new tab\)$/ })).toHaveCount(1);
    } finally {
      await server.stop();
    }
  });
}

test.describe('in dev', () => {
  let server: FixtureServer;
  let root: string;
  const get = async (path: string): Promise<string> => (await fetch(`${server.url}${path}`)).text();
  const main = (html: string): string | undefined => contentsOf(html, '<main[^>]*>', 'main');

  test.afterEach(async () => {
    await server.stop();
  });

  test('a page is the one that the build makes', async () => {
    root = await workingCopy('transform');
    await buildSite(root, { canonicalBase });
    server = await startDev(root, canonicalBase);
    // Only the addresses of scripts differ.
    const page = (html: string) => main(html)?.replace(/ (?:src|data-script)="[^"]*\/(?:browser|island-starter)[^"]*"/g, '');
    expect(page(await get('/'))).toBe(page(await pageOf(root)));
    expect(page(await get('/no-such-page'))).toBe(page(await pageOf(root, '404.html')));
  });

  test('what a transform could not change is said once', async () => {
    root = await workingCopy('transform');
    server = await startDev(root, canonicalBase);
    await get('/');
    await get('/');
    await expect(async () => {
      expect(server.printed().split("[dev]  /: transforms[0] (openInNewTab) can't change")).toHaveLength(2);
    }).toPass();
  });

  /* A transform can wait, and dev makes the other page in the meantime. Each has to
     go on with its own page after that. */
  test('two pages that are asked for at once are not mixed up', async () => {
    root = await siteWith({
      transforms: `
        async () => { await new Promise((r) => setTimeout(r, 50)); },
        eachLink(({ url, props }) => <a {...props} data-url={url.href} />),
      `,
    });
    const file = join(root, 'src', 'two.tsx');
    await writeFile(file, (await readFile(file, 'utf8')).replace('Two</h1>', '<a href="#top">Two</a></h1>'), 'utf8');
    server = await startDev(root, canonicalBase);
    await get('/two');
    const [, two, notFound] = await Promise.all([get('/'), get('/two'), get('/no-such-page')]);
    expect(two).toContain('data-url="https://site.example/two#top"');
    expect(notFound).toContain('data-url="https://site.example/404#top"');
  });

  test('a mistake in a transform or a check shows on the page', async () => {
    root = await siteWith({
      transforms: `eachElement('h1', () => { throw new Error('no such thing'); })`,
    });
    server = await startDev(root, canonicalBase);
    const overlay = await get('/two');
    expect(overlay).toContain("transforms[0] (eachElement('h1')) failed on /two:");
    expect(overlay).toContain('no such thing');
    expect(overlay).toContain('/src/transform.tsx:');
  });
});
