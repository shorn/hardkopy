/* What a build prints once the site is written: each page, with its file and what
   it ships, everything else that the site declares, and what its transforms
   couldn't change. It's how the build answers "what did my declaration become".
   Without it the only answer is reading the output tree, which is exactly the
   inspection the design is trying to make unnecessary. */
import { linesFor } from '#hardkopy/internal/check/check.ts';
import { IMAGE_URL_PREFIX } from '#hardkopy/internal/source/image-modules.ts';
import type { RenderedPage, Site } from '#hardkopy/internal/site/site-model.ts';
import { pageLabel } from '#hardkopy/internal/site/routes.ts';

export function printAccount(site: Site, pages: readonly RenderedPage[]): void {
  const images = site.files.filter(({ origin }) => origin === 'image');
  if (images.length > 0) console.log(`  images: ${images.length} -> out/site${IMAGE_URL_PREFIX}`);
  for (const page of pages) printLine(pageLabel(page), page.file, shippedWith(page));
  for (const { address, file, to } of site.redirects) {
    printLine(address, file, `(redirect -> ${to.address})`);
  }
  for (const { address, file, origin } of site.files) {
    if (origin === 'document') printLine(address, file);
  }
  for (const line of linesFor(pages.flatMap(({ unchanged }) => unchanged))) console.log(line);
  const scripts = [...new Set(pages.flatMap(({ loads }) => loads.scripts))];
  console.log(`\nBuilt ${site.pages.length} pages. Scripts: ${scripts.join(', ') || 'none'}`);
}

const printLine = (address: string, file: string, note = ''): void =>
  console.log(`  ${address.padEnd(24)} -> out/site/${file}   ${note}`.trimEnd());

const shippedWith = ({ address, loads: { scripts, stylesheets } }: RenderedPage): string =>
  [
    ...(address === undefined ? ['(notFound)'] : []),
    ...(scripts.length + stylesheets.length === 0
      ? []
      : [`(js: ${scripts.length}, css: ${stylesheets.length})`]),
  ].join(' ');
