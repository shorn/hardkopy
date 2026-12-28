/* What the host (internal/host.ts) knows about a site's own source files. */
import { existsSync, readFileSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizePath, type ViteDevServer } from 'vite';
import type { WrittenAt } from '#hardkopy/internal/written.ts';

export interface SourceFiles {
  /** The files that a page is made from: what its own file imports, and what the sitemap
      does, such as the layout. The files of other pages aren't among them. All paths start
      at the root. */
  usedBy: (page: { src: string }, pages: readonly { src: string }[]) => readonly string[];
  /** The files that the sitemap imports, without the pages. */
  usedBySitemap: (pages: readonly { src: string }[]) => readonly string[];
  /** Where a function of Hardkopy was called in the site, from the stack of an Error that it
      made. */
  callerIn: (stack: string) => WrittenAt | undefined;
}

export function sourceFilesOf(host: ViteDevServer, sitemap: string): SourceFiles {
  const { root } = host.config;
  const importedBy = (file: string): string[] => {
    const module = host.environments.ssr.moduleGraph.getModuleById(normalizePath(resolve(root, file)));
    return [...(module?.importedModules ?? [])]
      .flatMap((it) => it.file ?? [])
      .map((path) => normalizePath(relative(root, path)));
  };
  const reachedFrom = (starts: readonly string[], pages: readonly { src: string }[]): string[] => {
    // A site can have a page in the sitemap itself.
    const left = new Set(pages.map(({ src }) => src).filter((src) => !starts.includes(src)));
    const reached = new Set<string>();
    const visit = (file: string): void => {
      if (reached.has(file) || left.has(file) || !file.startsWith('src/')) return;
      reached.add(file);
      importedBy(file).forEach(visit);
    };
    starts.forEach(visit);
    return [...reached];
  };
  return {
    usedBy: ({ src }, pages) => reachedFrom([src, sitemap], pages),
    usedBySitemap: (pages) => reachedFrom([sitemap], pages),
    callerIn: (stack) => {
      const src = `${normalizePath(resolve(root, 'src'))}/`;
      for (const line of host.ssrRewriteStacktrace(stack).split('\n')) {
        const [, called = '', at] = /(?:\(|at )([^()]+):(\d+):\d+\)?$/.exec(line) ?? [];
        const path = called.startsWith('file:') ? fileURLToPath(called) : called;
        if (normalizePath(path).startsWith(src)) return { file: path, line: Number(at) };
      }
      return undefined;
    },
  };
}

/** The lines of a source file. None if it's gone, as can happen in dev. */
export function linesOf(root: string, file: string): readonly string[] {
  const path = resolve(root, file);
  return existsSync(path) ? readFileSync(path, 'utf8').split('\n') : [];
}
