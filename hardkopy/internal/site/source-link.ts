/* The links that name a page by its file: a relative one in markdown, and routeTo
   (build-library/route.ts). */
import { existsSync } from 'node:fs';
import { dirname, posix, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizePath } from 'vite';
import { decode } from '#hardkopy/internal/site/address.ts';
import { fileKindOf, isImage, isKnownKind } from '#hardkopy/internal/source/file-kind.ts';
import { linesToPublish } from '#hardkopy/internal/source/lines-to-publish.ts';
import { isRelative } from '#hardkopy/internal/site/look-up.ts';
import type { Site, SiteNotFoundPage, SitePage } from '#hardkopy/internal/site/site-model.ts';
import { currentRender } from '#hardkopy/internal/page/render-slot.ts';
import { markdownOf, type SourceFile, type SourceModel } from '#hardkopy/internal/source/source-model.ts';
import type { WrittenAt } from '#hardkopy/internal/page/written.ts';
import type { PageAddress } from '#hardkopy/internal/site/page-address.ts';
import { isFile, pathInPublic } from '#hardkopy/internal/source/public-file.ts';
import { pageLabel, srcUrl } from '#hardkopy/internal/site/routes.ts';

type PagesOfSite = Pick<Site, 'root' | 'pages' | 'notFound'>;

/** The page that a path from the root means, or what's wrong with the path. This is the
    only place that answers it, for links in markdown and for routeTo. The path can be a
    page's own file, or a `.md` file that the page imports. */
function pageOfSource(site: PagesOfSite, source: SourceModel, path: string): { page?: SitePage; problem?: string } {
  const meant = site.pages.filter((page) => page.src === path || markdownOf(source, page).includes(path));
  const [page, ...others] = meant;
  if (page === undefined) return { problem: whyNoPage(site, source, path) };
  if (others.length === 0) return { page };
  // The file of two pages doesn't say which of them is meant.
  const isFileEnough = new Set(meant.map(({ src }) => src)).size === meant.length;
  return {
    problem:
      `${path} could mean ${meant.map(({ name }) => name).join(' or ')} — ` +
      `write the ${isFileEnough ? 'file or the ' : ''}address of the one that you mean`,
  };
}

function whyNoPage({ root, pages, notFound }: PagesOfSite, source: SourceModel, path: string): string {
  if (notFound !== undefined && [notFound.src, ...markdownOf(source, notFound)].includes(path)) {
    return `${path} is not a page — it's part of the not-found page, which has no address`;
  }
  // For a folder: the pages in it, and the page beside it with the same name.
  const near = pages
    .filter(({ src }) => [posix.dirname(src), src.replace(/\.[^./]+$/, '')].includes(path))
    .map((page) => {
      const markdown = markdownOf(source, page);
      return markdown.length === 1 ? markdown[0] : page.src;
    });
  if (near.length > 0) {
    return `${path} is not a page — link to a page's file, such as ${near.slice(0, 5).join(' or ')}`;
  }
  if (!existsSync(resolve(root, path))) return `there's no file at ${path}`;
  if (isImage(path)) {
    return `${path} is an image — show it with ![](), or put it in public/ and link to it there`;
  }
  return `${path} is not a page — ${path.endsWith('.md') ? "no page's own file imports it" : 'no page claims it'}`;
}

/** A file that isn't a page, as a link to it means it. It has an address if the site passes it to
    publishAsIs(). Like an import, a link can lead to the asset-store. */
function otherFile(root: string, source: SourceModel, path: string): Pick<SourceFile, 'path' | 'address'> & Partial<SourceFile> | undefined {
  if (isKnownKind(path) || fileKindOf(path) === '') return undefined;
  const found = [path, path.replace(/^src\//, 'out/asset-root/')].find((it) => isFile(resolve(root, it)));
  return found === undefined ? undefined : (source.files.get(found) ?? { path: found });
}

/** What a link to a file says if nothing publishes the file. Whoever reads it was writing
    markdown, and may not know the code of the page. */
function whyNotPublished(root: string, { path, outcome }: Pick<SourceFile, 'path'> & Partial<SourceFile>, page: string): string {
  if (outcome === 'makes-something-else') {
    return `${path} isn't published, because the site makes something else of it — put a copy in public/, and link to that`;
  }
  return [
    `${path} isn't published, and a link in markdown doesn't publish a file by itself. Add this to ${page}:`,
    ...linesToPublish(root, page, [path], false).map((line) => `        ${line}`),
    '      Or move the file to public/, and link to it there.',
  ].join('\n');
}

/** The href of a link in markdown. A relative one in a `.md` file names a file, and
    gets the URL of its page, or of the file itself if that's published. Any other stays
    as it's written. Whether it leads anywhere is checked with everything else on the page,
    so that one build finds every broken link. `file` is undefined in an md template, and `line` is then that of the template. */
export function hrefForMarkdown(written: string, file: string | undefined, at: WrittenAt | undefined): string | undefined {
  const name = `md link (${written}) in ${file ?? 'an md template'}`;
  const { site, source, page: writtenOn, markdownLinks, written: noteTo, problems } = currentRender(name);
  const noted = (href: string): string => {
    markdownLinks.push({ name, href });
    if (at !== undefined) noteTo.links.push({ ...at, href });
    return href;
  };
  if (file === undefined || !isRelative(written) || written.startsWith('#')) {
    return noted(written);
  }
  const [path, fragment] = splitFragment(written);
  // An author can write './my%20page.md', and remark escapes a link that's written as
  // <./my page.md>.
  const target = resolve(site.root, dirname(file), decode(path) ?? path);
  const inPublic = pathInPublic(site.root, target);
  if (inPublic !== undefined && isFile(target)) return noted(`${site.prefix}/${inPublic}${fragment}`);
  const other = otherFile(site.root, source, normalizePath(relative(site.root, target)));
  if (other?.address !== undefined) return noted(`${site.prefix}${other.address}${fragment}`);
  const { page, problem } =
    other === undefined
      ? pageOfSource(site, source, normalizePath(relative(site.root, target)))
      : { page: undefined, problem: whyNotPublished(site.root, other, writtenOn.src) };
  if (page === undefined) {
    problems.push({ where: pageLabel(writtenOn), what: `${name}: ${problem}`, place: at && { known: [`${at.file}:${at.line}`] } });
    return undefined;
  }
  return noted(`${site.prefix}${page.address}${fragment}`);
}

const splitFragment = (ref: string): [string, string] => {
  const at = ref.indexOf('#');
  return at === -1 ? [ref, ''] : [ref.slice(0, at), ref.slice(at)];
};

/** What routeTo has for each page's `src`: the page's address, or why the file doesn't have
    one. */
export function addressesOfPages(
  site: PagesOfSite,
  source: SourceModel,
  prefix: string,
): { file: string; src: ImportMeta; page: PageAddress }[] {
  const all: readonly (SitePage | SiteNotFoundPage)[] = [...site.pages, ...(site.notFound ? [site.notFound] : [])];
  return all.map(({ src: path, declared: { src } }) => {
    const { page, problem = '' } = pageOfSource(site, source, path);
    return {
      file: normalizePath(fileURLToPath(srcUrl(src, path))),
      src,
      page: page === undefined ? { problem } : { address: `${prefix}${page.address}` },
    };
  });
}
