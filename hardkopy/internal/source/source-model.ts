/* The source-model: every file that the site is made from, what it refers to, and what
   happens to it. What a build makes from those files is in the other model, internal/site/site-model.ts.

   It comes from Vite's records, because Vite loads the files. It's made once the sitemap is
   loaded, and a build makes it again after compiling the scripts, because only then does
   Vite load what an import() in browser code leads to. Dev never gets that far, so its
   model doesn't have those files.

   Vite keeps no record of a url() in a stylesheet, so stylesheets are read here. */
import { readFileSync } from 'node:fs';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizePath, type ViteDevServer } from 'vite';
import { decode } from '#hardkopy/internal/site/address.ts';
import { urlsInCss } from '#hardkopy/internal/check/check-stylesheet.ts';
import { imageExtensions } from '#hardkopy/internal/source/content-type.ts';
import { isMdModuleId } from '#hardkopy/internal/source/md-transform.ts';
import { isFile, publicFileOfModule } from '#hardkopy/internal/source/public-file.ts';
import { stylesheetOfModule } from '#hardkopy/internal/source/stylesheet-module.ts';

export interface SourceModel {
  /** The path of the sitemap. Every path in the model starts at the root. */
  sitemap: string;
  /** By path. Files of npm packages, and Hardkopy's own, aren't here. */
  files: ReadonlyMap<string, SourceFile>;
}

export interface SourceFile {
  path: string;
  /** The files that this one refers to, in the order that it does. */
  refersTo: readonly string[];
  /** Those of them that are `.md` files which this one imports to render. One that it only
      imports with ?raw and the like isn't here. */
  markdown: readonly string[];
  /** Empty for the sitemap, and for a file whose name the site works out, as in
      import(new URL(name, import.meta.url).href). Vite has no record of who imported
      that (vite 8.0.16). */
  referredToBy: readonly string[];
  outcome: Outcome;
}

/** What happens to a file that something refers to. */
export type Outcome =
  | 'published-as-it-is'
  /** As a page's code and its markdown are. */
  | 'makes-something-else'
  /** Hardkopy doesn't know the file-kind, so it can't tell which of the two is right. */
  | 'unknown';

/** One module that refers to another, by the ids that Vite has for them. */
export interface ModuleReference {
  from: string;
  to: string;
}

/** `compiled` is what only compiling the scripts could find. */
export async function makeSourceModel(
  host: ViteDevServer,
  sitemap: string,
  compiled: readonly ModuleReference[] = [],
): Promise<SourceModel> {
  const { root } = host.config;
  const loaded = [...host.environments.ssr.moduleGraph.idToModuleMap.values()];
  const references = [
    ...loaded.flatMap(({ id, importedModules }) => [...importedModules].map((it) => ({ from: id ?? '', to: it.id ?? '' }))),
    ...compiled,
  ];
  const found = new Found();
  // One that nothing refers to, as far as Vite knows, is a file of the site too.
  for (const { id } of loaded) addModule(found, host, id ?? '');
  for (const { from, to } of references) {
    const [fromFile, toFile] = [addModule(found, host, from), addModule(found, host, to)];
    if (fromFile === undefined || toFile === undefined) continue;
    found.addReference(fromFile, toFile);
    // Asked of the id, because the file's path doesn't have the query any more.
    if (isMdModuleId(to)) found.addMarkdown(fromFile, toFile);
  }
  await addStylesheetReferences(found, host);
  return { sitemap, files: found.files(root) };
}

/** What's found so far, by absolute path. */
class Found {
  readonly outcomes = new Map<string, Outcome>();
  readonly #refersTo = new Map<string, Set<string>>();
  readonly #markdown = new Map<string, Set<string>>();

  /** A file can be referred to in several ways, as in './cup.png' and './cup.png?raw'. If it's
      published for one of them, it's published. */
  addFile(file: string, outcome: Outcome): void {
    const before = this.outcomes.get(file) ?? 'makes-something-else';
    this.outcomes.set(file, [before, outcome].find((it) => it !== 'makes-something-else') ?? before);
  }

  addReference(from: string, to: string): void {
    if (from === to) return;
    this.#refersTo.set(from, (this.#refersTo.get(from) ?? new Set()).add(to));
  }

  addMarkdown(from: string, to: string): void {
    this.#markdown.set(from, (this.#markdown.get(from) ?? new Set()).add(to));
  }

  files(root: string): Map<string, SourceFile> {
    const show = (file: string): string => normalizePath(relative(root, file));
    const referredToBy = new Map<string, string[]>();
    for (const [from, all] of this.#refersTo) {
      for (const to of all) referredToBy.set(to, [...(referredToBy.get(to) ?? []), show(from)]);
    }
    return new Map(
      [...this.outcomes].map(([file, outcome]) => [
        show(file),
        {
          path: show(file),
          refersTo: [...(this.#refersTo.get(file) ?? [])].map(show),
          markdown: [...(this.#markdown.get(file) ?? [])].map(show),
          referredToBy: referredToBy.get(file) ?? [],
          outcome,
        },
      ]),
    );
  }
}

/** Adds the file that a module is made from, and returns it. Some modules have none, and some
    files aren't the site's. */
function addModule(found: Found, { config }: ViteDevServer, id: string): string | undefined {
  const publicFile = publicFileOfModule(config.root, id);
  if (publicFile !== undefined) {
    found.addFile(publicFile, 'published-as-it-is');
    return publicFile;
  }
  const [file = '', query = ''] = (stylesheetOfModule(id) ?? id).split('?');
  if (file === '' || file.startsWith('\0') || !isOfSite(file)) return undefined;
  found.addFile(file, outcomeOfModule(file, query, config.assetsInclude));
  return file;
}

const ownFolders = ['browser', 'build-library', 'declaration', 'internal', 'tooling'].map((folder) =>
  normalizePath(fileURLToPath(new URL(`../../${folder}/`, import.meta.url))),
);

/** This leaves out markdown in an npm package too, so that doesn't belong to the page that
    imports it, and a link to it is refused. That's on purpose: hardly any site would have
    markdown there, so it isn't worth supporting. */
const isOfSite = (file: string): boolean =>
  !file.includes('/node_modules/') && !ownFolders.some((folder) => file.startsWith(folder));

const publishedKinds: ReadonlySet<string> = new Set([...imageExtensions, '.woff2', '.woff', '.ttf', '.otf', '.eot']);

/** `isVitesAsset` says whether Vite would publish the file without looking inside. Any other file
    is code by the time that it's a module, if need be because a plugin of the site's made it so. */
function outcomeOfModule(file: string, query: string, isVitesAsset: (file: string) => boolean): Outcome {
  // With ?raw and the like, the site says itself that it wants what's in the file.
  if (query !== '' && !/(?:^|&)url\b/.test(query)) return 'makes-something-else';
  if (publishedKinds.has(extname(file))) return 'published-as-it-is';
  return isVitesAsset(file) ? 'unknown' : 'makes-something-else';
}

/** Adds what the stylesheets refer to, and what the stylesheets among those do. An address that
    leads to no file isn't a reference, and checkStylesheets is what refuses it. */
async function addStylesheetReferences(found: Found, host: ViteDevServer): Promise<void> {
  // A Map also goes through what's added to it on the way.
  for (const file of found.outcomes.keys()) {
    if (extname(file) !== '.css' || !isFile(file)) continue;
    for (const address of urlsInCss(readFileSync(file, 'utf8'))) {
      const target = await fileInStylesheet(host, file, address);
      if (target === undefined || !isOfSite(target)) continue;
      found.addFile(target, outcomeInStylesheet(host.config.root, target));
      found.addReference(file, target);
    }
  }
}

function outcomeInStylesheet(root: string, file: string): Outcome {
  if (isInFolder(join(root, 'public'), file) || publishedKinds.has(extname(file))) return 'published-as-it-is';
  return extname(file) === '.css' ? 'makes-something-else' : 'unknown';
}

const isInFolder = (folder: string, file: string): boolean => file.startsWith(`${normalizePath(folder)}/`);

/** The file that an address in a stylesheet means, as Vite reads it (vite 8.0.16): a path from
    the stylesheet, one from public/ or the root, or an alias that the site has. */
async function fileInStylesheet(host: ViteDevServer, stylesheet: string, address: string): Promise<string | undefined> {
  const written = address.split(/[?#]/)[0] ?? '';
  if (written === '' || written.startsWith('//') || /^[a-z][a-z0-9+.-]*:/i.test(written)) return undefined;
  const path = decode(written) ?? written;
  const { root } = host.config;
  const places = path.startsWith('/') ? [join(root, 'public', path), join(root, path)] : [resolve(dirname(stylesheet), path)];
  const file = places.find(isFile);
  if (file !== undefined) return normalizePath(file);
  if (/^[./]/.test(path)) return undefined;
  const id = (await host.environments.client.pluginContainer.resolveId(path, stylesheet))?.id.split('?')[0];
  return id !== undefined && isFile(id) ? normalizePath(id) : undefined;
}

/** The `.md` files that a page's own file imports to render. A link to one of them leads to the
    page. One that a component imports isn't among them, because the component can be on any
    number of pages. */
export const markdownOf = ({ files }: SourceModel, { src }: { src: string }): readonly string[] =>
  files.get(src)?.markdown ?? [];

/** The files that a page is made from: what its own file refers to, and what the sitemap does,
    such as the layout. The files of other pages aren't among them. */
export const usedBy = (source: SourceModel, { src }: { src: string }, pages: readonly { src: string }[]): readonly string[] =>
  reachedFrom(source, [src, source.sitemap], pages);

/** The files that the sitemap refers to, without the pages. */
export const usedBySitemap = (source: SourceModel, pages: readonly { src: string }[]): readonly string[] =>
  reachedFrom(source, [source.sitemap], pages);

function reachedFrom({ files }: SourceModel, starts: readonly string[], pages: readonly { src: string }[]): string[] {
  // A site can have a page in the sitemap itself.
  const left = new Set(pages.map(({ src }) => src).filter((src) => !starts.includes(src)));
  const reached = new Set<string>();
  const visit = (path: string): void => {
    if (reached.has(path) || left.has(path) || !path.startsWith('src/')) return;
    reached.add(path);
    files.get(path)?.refersTo.forEach(visit);
  };
  starts.forEach(visit);
  return [...reached];
}
