/* Builds every site in two checkouts of Hardkopy, and says what differs: the
   files that each site builds to, or the error that refuses it.

     node compare-builds.ts <before> <after> [--browser]

   --browser ignores a page whose HTML text changed, if a real browser reads both
   as the same page. It needs Playwright and Chromium.

   Each checkout needs `npm install` at its top and in hardkopy/. The doc site and
   hello-world use the packages of whichever checkout has them installed. */
import { spawnSync, spawn } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

/** What a site builds to: its files, or the error. */
type Result = { files: Map<string, Buffer> } | { error: string };

const args = process.argv.slice(2);
const [before, after] = args.filter((arg) => !arg.startsWith('--')).map((path) => resolve(path));
if (before === undefined || after === undefined) {
  console.error('usage: node compare-builds.ts <before> <after> [--browser]');
  process.exit(1);
}
const scratch = mkdtempSync(join(tmpdir(), 'compare-builds-'));

const readFiles = (dir: string): Map<string, Buffer> =>
  new Map(
    readdirSync(dir, { recursive: true, withFileTypes: true })
      .filter((entry) => !entry.isDirectory())
      .map((entry) => join(entry.parentPath, entry.name))
      .sort()
      .map((file) => [file.slice(dir.length + 1), readFileSync(file)]),
  );

function run(script: string, cwd: string): Promise<string | undefined> {
  return new Promise((done) => {
    const child = spawn('node', ['--input-type=module', '-e', script], { cwd, stdio: ['ignore', 'ignore', 'pipe'] });
    let stderr = '';
    child.stderr.on('data', (chunk) => (stderr += chunk));
    child.on('close', (code) => done(code === 0 ? undefined : (stderr.split('@@error@@')[1] ?? stderr)));
  });
}

const reportError = (body: string): string =>
  `try { ${body} } catch (e) { console.error('@@error@@' + e.message); process.exit(1); } process.exit(0);`;

/** One of Hardkopy's test sites, built from source as the tests build it. */
async function buildTestSite(checkout: string, name: string): Promise<Result> {
  const site = join(checkout, 'hardkopy/test/fixture', name);
  const facts = {
    highlight: { theme: 'github-light', langs: ['tsx', 'ts', 'json'] },
    ...(existsSync(join(site, 'store')) ? { assetStore: join(site, 'store') } : {}),
    ...(/^feed/.test(name) ? { canonicalBase: 'https://example.com' } : {}),
    ...(/prefix/.test(name) ? { canonicalBase: 'https://example.com/docs' } : {}),
  };
  const error = await run(
    reportError(`const { buildFixture } = await import(${JSON.stringify(join(checkout, 'hardkopy/test/fixture.ts'))}); await buildFixture(${JSON.stringify(name)}, ${JSON.stringify(facts)});`),
    join(checkout, 'hardkopy'),
  );
  return error === undefined ? { files: readFiles(join(site, 'out/site')) } : { error: error.replaceAll(checkout, '').trim() };
}

/** A real site in website/, built with the checkout's compiled Hardkopy. */
async function buildRealSite(checkout: string, other: string, path: string): Promise<Result> {
  const packages = [checkout, other].map((root) => join(root, path, 'node_modules')).find((dir) => existsSync(dir));
  if (packages === undefined) return { error: `not built: run npm install in ${path}` };
  // The doc site checks its links to other files of the repo, so it's beside those.
  const repo = mkdtempSync(join(scratch, 'repo-'));
  const site = join(repo, path);
  for (const { name } of readdirSync(checkout, { withFileTypes: true }).filter((entry) => entry.isDirectory())) {
    if (!['.git', 'node_modules', 'website'].includes(name)) symlinkSync(join(checkout, name), join(repo, name), 'junction');
  }
  cpSync(join(checkout, 'website'), join(repo, 'website'), { recursive: true, filter: (from) => !/[\\/](node_modules|out)$/.test(from) });
  mkdirSync(join(site, 'node_modules'));
  for (const name of readdirSync(packages)) {
    const target = name === 'hardkopy' ? checkout : join(packages, name);
    if (name !== '.bin') symlinkSync(target, join(site, 'node_modules', name), 'junction');
  }
  const steps = ['prepare.ts', 'build.ts'].filter((file) => existsSync(join(site, 'script', file)));
  const error = await run(reportError(steps.map((file) => `await import('./script/${file}');`).join(' ')), site);
  return error === undefined ? { files: readFiles(join(site, 'out/site')) } : { error: error.replaceAll(site, '').trim() };
}

async function buildAll(checkout: string, other: string): Promise<Map<string, Result>> {
  const compiled = spawnSync('npx', ['tsc'], { cwd: checkout, shell: process.platform === 'win32', encoding: 'utf8' });
  if (compiled.status !== 0) throw new Error(`${checkout} doesn't compile:\n${compiled.stdout}`);
  const testSites = readdirSync(join(checkout, 'hardkopy/test/fixture')).filter((name) =>
    statSync(join(checkout, 'hardkopy/test/fixture', name)).isDirectory(),
  );
  const jobs: [string, () => Promise<Result>][] = [
    ...testSites.map((name): [string, () => Promise<Result>] => [name, () => buildTestSite(checkout, name)]),
    ...['website/doc', 'website/example/hello-world'].map((path): [string, () => Promise<Result>] => [path, () => buildRealSite(checkout, other, path)]),
  ];
  const results = new Map<string, Result>();
  const worker = async (): Promise<void> => {
    for (let job = jobs.shift(); job !== undefined; job = jobs.shift()) results.set(job[0], await job[1]());
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
  return results;
}

async function browserComparer(): Promise<{ same: (a: string, b: string) => Promise<boolean>; close: () => Promise<void> }> {
  const { chromium } = createRequire(join(after!, 'hardkopy/package.json'))('@playwright/test');
  const browser = await chromium.launch(process.env['CHROMIUM'] === undefined ? {} : { executablePath: process.env['CHROMIUM'] });
  const page = await browser.newPage();
  const compare = `([a, b]) => { const read = (t) => new DOMParser().parseFromString(t, 'text/html'); return read(a).isEqualNode(read(b)); }`;
  return { same: (a, b) => page.evaluate(`(${compare})(${JSON.stringify([a, b])})`), close: () => browser.close() };
}

const was = await buildAll(before, after);
const is = await buildAll(after, before);
const browser = args.includes('--browser') ? await browserComparer() : undefined;
const differences: string[] = [];
let sameInBrowser = 0;
for (const name of new Set([...was.keys(), ...is.keys()])) {
  const a = was.get(name);
  const b = is.get(name);
  if (a === undefined || b === undefined) differences.push(`${name}: only in ${a === undefined ? 'after' : 'before'}`);
  else if ('error' in a || 'error' in b) {
    const [x, y] = [a, b].map((r) => ('error' in r ? r.error : `it builds ${r.files.size} files`));
    if (x !== y) differences.push(`${name}:\n    before: ${x}\n    after:  ${y}`);
  } else
    for (const file of new Set([...a.files.keys(), ...b.files.keys()])) {
      const [x, y] = [a.files.get(file), b.files.get(file)];
      if (x === undefined || y === undefined) differences.push(`${name}: ${file} is only in ${x === undefined ? 'after' : 'before'}`);
      else if (!x.equals(y)) {
        if (file.endsWith('.html') && (await browser?.same(x.toString(), y.toString()))) sameInBrowser++;
        else differences.push(`${name}: ${file} differs`);
      }
    }
}
await browser?.close();
rmSync(scratch, { recursive: true, force: true });
const built = [...is.values()].filter((result) => 'files' in result).length;
console.log(`${is.size} sites: ${built} build, ${is.size - built} are refused.`);
if (sameInBrowser > 0) console.log(`${sameInBrowser} pages have different text, and are the same page in a browser.`);
console.log(differences.length === 0 ? 'No differences.' : `${differences.length} differences:\n  ${differences.join('\n  ')}`);
process.exit(differences.length === 0 ? 0 : 1);
