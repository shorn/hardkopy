/* Stops the build at a file of a kind that Hardkopy doesn't know, because it could be there to be
   published, and could just as well be source code whose Vite plugin is missing. Only the site
   can say which, and the message says how. */
import { basename, relative } from 'node:path';
import { normalizePath, type ViteDevServer } from 'vite';
import { filesWithBrowserValues } from '#hardkopy/internal/browser/browser-export.ts';
import { cleanName } from '#hardkopy/internal/site/address.ts';
import { fileKindOf, isCode, isStylesheet } from '#hardkopy/internal/source/file-kind.ts';
import { linesToPublish } from '#hardkopy/internal/source/lines-to-publish.ts';
import type { SourceFile, SourceModel } from '#hardkopy/internal/source/source-model.ts';

/** `step` is the step of the build in which the files were found. */
export function refuseUnknownKinds(host: ViteDevServer, source: SourceModel, step: 'load-sitemap' | 'browser-compile'): void {
  const unknown = [...source.files.values()].filter(({ outcome }) => outcome === 'unknown');
  if (unknown.length === 0) return;
  const { root } = host.config;
  const inBrowser = reachedFrom(source, filesWithBrowserValues(host).map((file) => normalizePath(relative(root, file))));
  // Files with the same place for their code are together, so that it can be pasted in one go.
  const together = Map.groupBy(unknown, (file) => JSON.stringify(placeFor(source, file, inBrowser)));
  const what = unknown.length === 1 ? 'a file of a kind' : 'files of kinds';
  const whether = unknown.length === 1 ? 'it' : 'them';
  throw new Error(
    [
      `[${step}] the site uses ${what} that Hardkopy doesn't know, so it can't tell whether to publish ${whether}:`,
      ...[...together.values()].flatMap((files) => [
        ...files.map(({ path, referredToBy }) => `  ${path}${referredToBy.length === 0 ? '' : `, used by ${referredToBy.join(' and ')}`}`),
        ...whatToDo(root, files, placeFor(source, files[0]!, inBrowser)).map((line) => `      ${line}`),
      ]),
    ].join('\n'),
  );
}

/** Where code could publish a file. */
interface Place {
  /** The nearest code that leads to the file and isn't for the browser, such as the page that
      imports a `.md` which shows it. */
  code?: string | undefined;
  /** Code for the browser that uses the file. It can't publish anything. */
  browserCode?: string | undefined;
  isUsedByCode: boolean;
}

function placeFor({ files }: SourceModel, { referredToBy }: SourceFile, inBrowser: ReadonlySet<string>): Place {
  // A Set also goes through what's added to it on the way.
  const users = new Set(referredToBy.filter((it) => !isStylesheet(it)));
  let browserCode: string | undefined;
  for (const user of users) {
    if (isCode(user) && !inBrowser.has(user)) return { code: user, browserCode, isUsedByCode: referredToBy.includes(user) };
    if (isCode(user)) browserCode ??= user;
    for (const it of files.get(user)?.referredToBy ?? []) users.add(it);
  }
  return { browserCode, isUsedByCode: false };
}

function whatToDo(root: string, files: readonly SourceFile[], { code, browserCode, isUsedByCode }: Place): string[] {
  const paths = files.map(({ path }) => path);
  const it = files.length === 1 ? 'it' : 'them';
  const names = paths.map((path) => `public/${cleanName(basename(path))}`).join(' and ');
  const kinds = [...new Set(paths.map(fileKindOf))].filter((kind) => kind !== '');
  const plugin =
    kinds.length === 0 ? [] : [`If a Vite plugin should make something of a ${kinds.join(' or ')} file, add it to vite.config.ts.`];
  if (code === undefined && browserCode === undefined) {
    const addresses = paths.map((path) => `url(/${cleanName(basename(path))})`).join(' and ');
    const inStylesheet = files.some(({ referredToBy }) => referredToBy.some(isStylesheet)) ? `, and write ${addresses} in the stylesheet` : '';
    return [`To publish ${it}, move ${it} to ${names}${inStylesheet}.`, ...plugin];
  }
  const lines = (into: string, isAddressUsed: boolean): string[] => linesToPublish(root, into, paths, isAddressUsed).map((line) => `  ${line}`);
  const how =
    browserCode !== undefined
      ? [
          `${browserCode} runs in the browser, and only code that runs in the build can publish a file. To publish ${it}, take ${it} out of there,`,
          code === undefined
            ? 'pass the import to publishAsIs() on the page, and give the island the address as a prop.'
            : `write this in ${code}, and give the island the address as a prop:`,
          ...(code === undefined ? [] : lines(code, true)),
        ]
      : isUsedByCode
        ? [`To publish ${it}, write this in ${code}, and use what publishAsIs() gives you as the address:`, ...lines(code!, true)]
        : [`To publish ${it}, add this to ${code}:`, ...lines(code!, false)];
  return [...how, `Or move ${it} to ${names}. Everything in public/ is published under its own name.`, ...plugin];
}

/** These files, and every one that they lead to. */
function reachedFrom({ files }: SourceModel, from: readonly string[]): ReadonlySet<string> {
  const reached = new Set(from);
  for (const file of reached) for (const it of files.get(file)?.refersTo ?? []) reached.add(it);
  return reached;
}
