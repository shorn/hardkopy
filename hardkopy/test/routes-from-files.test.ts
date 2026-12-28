/* withRoutesFromFiles, for a site that wants its routes to come from its files.
   Hardkopy never calls it, so it's tested without a site (doc/code/testing.md). */
import { expect, test } from '@playwright/test';
import { withRoutesFromFiles, type PageFile } from '#hardkopy/declaration/routes-from-files.ts';

const pageAt = (url: string): PageFile<string> => ({
  src: { url: new URL(url, 'file:///my site/src/page/').href } as ImportMeta,
  metadata: url,
  body: () => null,
});
const pageRoot = new URL('file:///my site/src/page/');
const routesOf = (pages: PageFile<string>[], root = pageRoot): string[] =>
  withRoutesFromFiles(pages, root).map(({ route }) => route);

for (const [path, route] of [
  ['index.tsx', '/'],
  ['intro/why.tsx', '/intro/why'],
  ['intro/why/index.tsx', '/intro/why'],
  ['reindex.tsx', '/reindex'],
  ['version-1.26.tsx', '/version-1.26'],
  ['version-1.26/index.tsx', '/version-1.26'],
  ['caf\u00e9.tsx', '/caf\u00e9'],
] as const) {
  test(`${path} is ${route}`, () => {
    expect(routesOf([pageAt(path)])).toEqual([route]);
  });
}

test("pageRoot doesn't need a slash at the end", () => {
  expect(routesOf([pageAt('why.tsx')], new URL('file:///my site/src/page'))).toEqual(['/why']);
});

test("a page's own route wins, wherever its file is", () => {
  expect(
    routesOf([
      pageAt('why.tsx'),
      { ...pageAt('why.tsx'), route: '/reason' },
      { ...pageAt('../elsewhere.tsx'), route: '/other' },
    ]),
  ).toEqual(['/why', '/reason', '/other']);
});

test('a page outside pageRoot without a route of its own is refused', () => {
  for (const path of ['../why.tsx', '../page-two/why.tsx']) {
    expect(() => routesOf([pageAt(path)])).toThrow(
      /^page file:.*why\.tsx isn't in file:\/\/\/my site\/src\/page\/, so it has to have a route of its own in the sitemap$/,
    );
  }
});

/* For tsc, which checks this file and doesn't run it. Each line below one of these
   comments has to be an error, or tsc complains about the comment. */
const why = pageAt('why.tsx');
const wrongStylesheet = { ...why, stylesheets: ['./wrong.css'] };
export const refusedByTsc = (): unknown => [
  // @ts-expect-error a misspelt route
  withRoutesFromFiles([why, { ...why, rout: '/x' }], pageRoot),
  // @ts-expect-error a page's own export of the wrong type
  withRoutesFromFiles([why, wrongStylesheet], pageRoot),
  // @ts-expect-error a page without metadata
  withRoutesFromFiles([why, { src: why.src, body: why.body }], pageRoot),
  // @ts-expect-error a path in place of a URL
  withRoutesFromFiles([why], './page/'),
];
