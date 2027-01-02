/* What a site's modules export for a browser: functions (browser/browser-function.ts) and
   starters (browser/create-island-starter.ts). Each file that has one is compiled, and a
   page gets the script's address.

   They're looked for in the modules that the host has loaded, so the site doesn't list them
   anywhere else. */
import { fileURLToPath } from 'node:url';
import { normalizePath, type ViteDevServer } from 'vite';
import type { BrowserFunction } from '#hardkopy/browser/browser-function.ts';
import type { IslandStarter } from '#hardkopy/browser/create-island-starter.ts';
import type { Stylesheet } from '#hardkopy/declaration/stylesheet.ts';
import { starterEntry, starterId } from '#hardkopy/internal/browser/browser-entry.ts';
import type { PageAddresses } from '#hardkopy/internal/site/page-address.ts';

export type BrowserValue = Pick<BrowserFunction<unknown> | IslandStarter<string>, 'kind' | 'url'>;

export interface BrowserExport {
  value: BrowserValue;
  /** The name that its file exports it by. */
  name: string;
  /** For a starter: what its islands call it. */
  starterId?: string | undefined;
  /** The absolute path of the module that a browser loads for it. */
  module: string;
  /** Why a browser can't have it, if it can't. */
  problem?: string | undefined;
}

/** What a page writes for one. */
export interface BrowserFile {
  name: string;
  starterId?: string | undefined;
  /** The address of its script. */
  address: string;
  /** The addresses of the stylesheets that the script imports. */
  stylesheets: readonly string[];
}

/** Either is by the value that the site's file exports. */
export type BrowserFiles = ReadonlyMap<BrowserValue, BrowserFile | { problem: string }>;

/** The files that export something for the browser, by absolute path. */
export const filesWithBrowserValues = (host: ViteDevServer): string[] => browserValues(host).map(({ file }) => file);

function browserValues(host: ViteDevServer): { file: string; name: string; value: BrowserValue }[] {
  return [...host.environments.ssr.moduleGraph.idToModuleMap.values()].flatMap(({ file, ssrModule }) =>
    file === null || ssrModule === null
      ? []
      : Object.entries(ssrModule).flatMap(([name, value]) =>
          // Another file can export the same one again.
          isBrowserValue(value) && fileOf(value) === file ? [{ file, name, value }] : [],
        ),
  );
}

export function browserExports(host: ViteDevServer, pages: PageAddresses): BrowserExport[] {
  const found = new Map<BrowserValue, BrowserExport>();
  for (const { file, name, value } of browserValues(host)) {
    if (found.has(value)) continue;
    const isStarter = value.kind === 'islandStarter';
    const module = isStarter ? starterEntry(file, name) : file;
    const problem =
      pages.of(file) === undefined
        ? undefined
        : `${name} is in a page's own file, and that never goes to the browser — put it in another file`;
    found.set(value, {
      value,
      name,
      starterId: isStarter ? starterId(host.config.root, file, name) : undefined,
      module,
      problem,
    });
  }
  return [...found.values()];
}

const isBrowserValue = (value: unknown): value is BrowserValue =>
  typeof value === 'object' && value !== null && 'kind' in value && 'url' in value &&
  (value.kind === 'browserFunction' || value.kind === 'islandStarter');

/** The absolute path of the file that something is in, by its import.meta.url. */
export const fileOf = ({ url }: { url: string }): string => normalizePath(fileURLToPath(url.split('?')[0]!));

/** What a page writes for each, once `compiledAs` knows where a module's script is. */
export const browserFilesOf = (
  exports: readonly BrowserExport[],
  compiledAs: (module: string) => Pick<BrowserFile, 'address' | 'stylesheets'>,
): BrowserFiles =>
  new Map(
    exports.map(({ value, name, starterId, module, problem }) => [
      value,
      problem === undefined ? { name, starterId, ...compiledAs(module) } : { problem },
    ]),
  );

/** The stylesheets that these list, each once, in the order that they come in. */
export const stylesheetsOf = (...lists: readonly { stylesheets?: readonly Stylesheet[] | undefined }[]): Stylesheet[] => [
  ...new Map(lists.flatMap(({ stylesheets = [] }) => stylesheets).map((it) => [it.url, it])).values(),
];
