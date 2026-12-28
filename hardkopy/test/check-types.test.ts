/* build() has the site's own tsc check it before anything else. Contract family
   (doc/code/testing.md), and the only file that runs the whole of build(): the other
   tests leave this step out, for the reason in fixture.ts. */
import { access, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { checkTypes } from '#hardkopy/internal/check-types.ts';
import { build } from '#hardkopy/tooling/build.ts';
import { editSitemap, workingCopy } from './fixture.ts';

const buildAll = (root: string): Promise<void> => build({ root, sitemap: 'src/sitemap.tsx' });
const pageOf = (root: string): string => join(root, 'out', 'site', 'index.html');

/** A copy of a fixture with what a real site has as well, a tsconfig.json. */
async function typedCopy(): Promise<string> {
  const root = await workingCopy('minimal');
  await writeFile(
    join(root, 'tsconfig.json'),
    JSON.stringify({
      extends: '../../../../tsconfig.json',
      compilerOptions: { noEmit: true, allowArbitraryExtensions: true, rootDirs: ['src', 'out/sidecar'] },
      include: ['src'],
      exclude: [],
    }),
    'utf8',
  );
  return root;
}

/* Nothing calls prepare() here, and tsc only knows an image by the type that it
   generates. */
test('a site without a type error builds, with the types of its images', async () => {
  const root = await typedCopy();
  await writeFile(join(root, 'src', 'dot.svg'), '<svg xmlns="http://www.w3.org/2000/svg"/>', 'utf8');
  await editSitemap(root, "import type { ReactNode }", "import dot from './dot.svg';\nimport type { ReactNode }");
  await editSitemap(root, '<h1>minimal</h1>', '<img src={dot} alt="" />');
  await buildAll(root);
  expect(await readFile(pageOf(root), 'utf8')).toContain('<img src="data:image/svg+xml');
});

test('a type error stops the build before it writes anything, and says where it is', async () => {
  const root = await typedCopy();
  await editSitemap(root, "metadata: { title: 'Minimal' }", 'metadata: {}');
  await expect(buildAll(root)).rejects.toThrow(
    /^\[check] tsc found mistakes in the site:\nsrc\/sitemap\.tsx\(\d+,\d+\): error TS\d+: .*title/s,
  );
  await expect(access(pageOf(root))).rejects.toThrow('ENOENT');
});

test('a site without a tsconfig.json is refused, saying why it needs one', async () => {
  await expect(buildAll(await workingCopy('minimal'))).rejects.toThrow(
    /^\[check] there's no tsconfig\.json in .*minimal — the build has tsc check the site/,
  );
});

/* It has to be outside this repo, because node would find the repo's typescript. */
test('a site without typescript is refused, saying how to install it', async () => {
  const root = await mkdtemp(join(tmpdir(), 'hardkopy-'));
  try {
    await writeFile(join(root, 'tsconfig.json'), '{}', 'utf8');
    expect(() => checkTypes(root)).toThrow(/typescript isn't installed in .* run `npm install --save-dev typescript`/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
