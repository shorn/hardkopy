import type { PageFile } from 'hardkopy/declaration/routes-from-files';
import type { Metadata } from '#src/metadata.ts';

/** The pages among some files that Vite's `import.meta.glob` found. A file is a page if it
    exports `src`. The others are components.

    tsc can't check what a glob finds, so this stops the build if a page lacks something. */
export const pagesIn = (files: Readonly<Record<string, object>>): PageFile<Metadata>[] =>
  Object.entries(files)
    .filter(([, file]) => 'src' in file)
    .map(([path, file]) => {
      const { metadata, body } = file as Partial<PageFile<Partial<Metadata>>>;
      const missing = [
        ...(['title', 'description'] as const).filter((name) => !metadata?.[name]).map((name) => `a ${name} in its metadata`),
        ...(typeof body === 'function' ? [] : ['a body']),
      ];
      if (missing.length > 0) {
        throw new Error(`${path} exports src, so it's a page, and it needs ${missing.join(' and ')}`);
      }
      return file as PageFile<Metadata>;
    });
