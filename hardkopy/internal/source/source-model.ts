/* The source-model: every file that the site is made from, what it refers to, and what
   happens to it. What a build makes from those files is in the other model, internal/site/site-model.ts.

   It comes from Vite's records, because Vite loads the files. It's made once the sitemap is
   loaded, and a build makes it again after compiling the scripts, because only then does
   Vite load what an import() in browser code leads to. Dev never gets that far, so its
   model doesn't have those files.

   Vite keeps no record of what a stylesheet refers to, so stylesheets are read here. */
import { readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { createIdResolver, normalizePath, type EnvironmentModuleNode, type ViteDevServer } from 'vite';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';
import { fileOf } from '#hardkopy/internal/browser/browser-export.ts';
import { decode } from '#hardkopy/internal/site/address.ts';
import { filesInStylesheet } from '#hardkopy/internal/check/check-stylesheet.ts';
import { hasQuery, isCode, isKnownKind, isPublishedKind, isStylesheet } from '#hardkopy/internal/source/file-kind.ts';
import type { ImportedFiles } from '#hardkopy/internal/source/imported-file.ts';
import { isMdModuleId } from '#hardkopy/internal/source/md-transform.ts';
import { isFile, pathInPublic, publicFileOfModule } from '#hardkopy/internal/source/public-file.ts';
import { isInFolder, isOfSite } from '#hardkopy/internal/source/site-file.ts';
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
  /** The path inside the site (internal/site/address.ts) that an import publishes it at. */
  address?: string | undefined;
}

/** What happens to a file that something refers to. */
export type Outcome =
  | 'published-as-is'
  /** As a page's code and its markdown are. */
  | 'makes-something-else'
  /** Hardkopy doesn't know the file-kind, and the site doesn't say what to do with the file. So
      the build stops (internal/check/check-file-kind.ts). */
  | 'unknown';

/** One module that refers to another, by the ids that Vite has for them. */
export interface ModuleReference {
  /** Undefined if all that's known is that something does. */
  from: string | undefined;
  to: string;
}

/** `sitemap` is what the file at `path` exports. `compiled` is what only compiling the scripts could find. */
export async function makeSourceModel(
  host: ViteDevServer,
  path: string,
  sitemap: Sitemap<unknown>,
  imported: ImportedFiles,
  compiled: readonly ModuleReference[] = [],
): Promise<SourceModel> {
  const { root } = host.config;
  const loaded = modulesInUse(host, path, sitemap);
  const references = [
    ...loaded.flatMap(({ id, importedModules }) => [...importedModules].map((it) => ({ from: id ?? '', to: it.id ?? '' }))),
    ...compiled,
  ];
  const found = new Found();
  const add = (id: string): string | undefined => addModule(found, host, imported, id);
  // One that nothing refers to, as far as Vite knows, is a file of the site too.
  for (const { id } of loaded) add(id ?? '');
  for (const { from, to } of references) {
    const toFile = add(to);
    const fromFile = from === undefined ? undefined : add(from);
    if (from === undefined || fromFile === undefined || toFile === undefined) continue;
    found.addReference(fromFile, toFile);
    // Asked of the id, because the file's path doesn't have the query any more.
    if (isMdModuleId(to)) found.addMarkdown(fromFile, toFile);
    if (imported.isPublishedBy(from, to)) found.addFile(toFile, 'published-as-is');
  }
  await addStylesheetReferences(found, host);
  return { sitemap: path, files: found.files(root, imported) };
}

/** What's known about the modules of each host from the last time. Both have their ids. */
const before = new WeakMap<ViteDevServer, { used: Set<string>; loadedByName: Set<string> }>();

/** The modules that the site has now. In dev, Vite still has every one that it loaded earlier
    in the session as well (vite 8.0.16).

    Vite doesn't know that a module is imported if the site works out its name. So a module that
    nothing is known to lead to was loaded like that, unless something did lead to it earlier.
    The sitemap says for itself which files are pages. */
function modulesInUse(host: ViteDevServer, path: string, sitemap: Sitemap<unknown>): EnvironmentModuleNode[] {
  const { moduleGraph } = host.environments.ssr;
  const known = before.get(host) ?? { used: new Set(), loadedByName: new Set() };
  before.set(host, known);
  const pages = [...sitemap.pages, sitemap.notFound].flatMap((page) => (page?.src?.url === undefined ? [] : [fileOf(page.src)]));
  const used = new Set<EnvironmentModuleNode>();
  const use = (module: EnvironmentModuleNode): void => {
    const reached = new Set([module]);
    // A Set also goes through what's added to it on the way.
    for (const it of reached) {
      if (used.has(it)) continue;
      used.add(it);
      for (const imported of it.importedModules) reached.add(imported);
    }
  };
  for (const id of [normalizePath(resolve(host.config.root, path)), ...pages, ...known.loadedByName]) {
    const module = moduleGraph.getModuleById(id);
    if (module !== undefined) use(module);
  }
  // They're in the order that Vite loaded them in, so each is before what it imports.
  for (const module of moduleGraph.idToModuleMap.values()) {
    const id = module.id ?? '';
    if (used.has(module) || known.used.has(id)) continue;
    known.loadedByName.add(id);
    use(module);
  }
  for (const { id } of used) known.used.add(id ?? '');
  return [...used];
}

/** What's found so far, by absolute path. */
class Found {
  readonly outcomes = new Map<string, Outcome>();
  /** Those that Vite or a browser reads as one. A stylesheet whose text is all that the site
      wants isn't here. */
  readonly stylesheets = new Set<string>();
  readonly #refersTo = new Map<string, Set<string>>();
  readonly #markdown = new Map<string, Set<string>>();

  /** A file can be referred to in several ways, as in './cup.png' and './cup.png?raw'. If it's
      published for one of them, it's published, and the site has said what to do with it. */
  addFile(file: string, outcome: Outcome): void {
    const both = [this.outcomes.get(file), outcome];
    this.outcomes.set(file, (['published-as-is', 'unknown'] as const).find((it) => both.includes(it)) ?? 'makes-something-else');
  }

  addReference(from: string, to: string): void {
    if (from === to) return;
    this.#refersTo.set(from, (this.#refersTo.get(from) ?? new Set()).add(to));
  }

  addMarkdown(from: string, to: string): void {
    this.#markdown.set(from, (this.#markdown.get(from) ?? new Set()).add(to));
  }

  files(root: string, imported: ImportedFiles): Map<string, SourceFile> {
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
          address: outcome === 'published-as-is' ? imported.addressOf(file) : undefined,
        },
      ]),
    );
  }
}

/** Adds the file that a module is made from, and returns it. Some modules have none, and some
    files aren't the site's. */
function addModule(found: Found, { config }: ViteDevServer, imported: ImportedFiles, id: string): string | undefined {
  const { root } = config;
  const publicFile = isInFolder(root, id) ? undefined : publicFileOfModule(root, id);
  if (publicFile !== undefined) {
    found.addFile(publicFile, 'published-as-is');
    if (isStylesheet(publicFile)) found.stylesheets.add(publicFile);
    return publicFile;
  }
  const [file = '', query = ''] = (stylesheetOfModule(id) ?? id).split('?');
  if (file === '' || file.startsWith('\0') || !isOfSite(root, file)) return undefined;
  const outcome = outcomeOfModule(file, query, imported.isUnknown(file));
  found.addFile(file, pathInPublic(root, file) === undefined ? outcome : 'published-as-is');
  if (isStylesheet(file) && !hasQuery(query, 'raw')) found.stylesheets.add(file);
  return file;
}

/** `isUnknown` says that an import of the file found nothing that knows what to do with it. */
function outcomeOfModule(file: string, query: string, isUnknown: boolean): Outcome {
  // The site says itself that it wants what's in the file, or has Vite compile it.
  if (hasQuery(query, 'raw', 'inline', 'init', 'worker', 'sharedworker')) return 'makes-something-else';
  const isAddressWanted = hasQuery(query, 'url', 'no-inline');
  if (isPublishedKind(file) || (isCode(file) && isAddressWanted)) return 'published-as-is';
  return isUnknown || (!isKnownKind(file) && isAddressWanted) ? 'unknown' : 'makes-something-else';
}

/** Adds what the stylesheets refer to, and what the stylesheets among those do. An address that
    leads to no file isn't a reference, and checkStylesheets is what refuses it. */
async function addStylesheetReferences(found: Found, host: ViteDevServer): Promise<void> {
  const { root } = host.config;
  // What Vite resolves an @import with. An ordinary import would have dev bundle the JavaScript
  // of a package that only its stylesheet is wanted from.
  const resolver = createIdResolver(host.config, { extensions: ['.css'], mainFields: ['style'], conditions: ['style'], tryIndex: false });
  const resolveId = (path: string, stylesheet: string): Promise<string | undefined> =>
    resolver(host.environments.client, path, stylesheet);
  // A Set also goes through what's added to it on the way.
  for (const file of found.stylesheets) {
    if (!isFile(file)) continue;
    for (const address of filesInStylesheet(file, readFileSync(file, 'utf8'))) {
      const target = await fileInStylesheet(root, file, address, resolveId);
      if (target === undefined || !isOfSite(root, target)) continue;
      found.addFile(target, outcomeInStylesheet(root, target));
      if (isStylesheet(target)) found.stylesheets.add(target);
      found.addReference(file, target);
    }
  }
}

function outcomeInStylesheet(root: string, file: string): Outcome {
  if (pathInPublic(root, file) !== undefined || isPublishedKind(file)) return 'published-as-is';
  return isStylesheet(file) ? 'makes-something-else' : 'unknown';
}

/** The file that an address in a stylesheet means, as Vite reads it (vite 8.0.16): a path from
    the stylesheet, one from public/ or the root, or an alias that the site has. */
async function fileInStylesheet(
  root: string,
  stylesheet: string,
  address: string,
  resolveId: (path: string, stylesheet: string) => Promise<string | undefined>,
): Promise<string | undefined> {
  const written = address.split(/[?#]/)[0] ?? '';
  if (written === '' || written.startsWith('//') || /^[a-z][a-z0-9+.-]*:/i.test(written)) return undefined;
  const path = decode(written) ?? written;
  const places = path.startsWith('/') ? [join(root, 'public', path), join(root, path)] : [resolve(dirname(stylesheet), path)];
  const file = places.find(isFile);
  if (file !== undefined) return normalizePath(file);
  if (/^[./]/.test(path)) return undefined;
  const id = (await resolveId(path, stylesheet))?.split('?')[0];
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
