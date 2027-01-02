/* The address of each page, on the `src` that the page exports. Hardkopy puts it there once
   the sitemap is loaded, and routeTo (build-library/route.ts) reads it. */

export type PageAddress =
  | { address: string; problem?: undefined }
  /** For a file that isn't one page. It's the reason. */
  | { address?: undefined; problem: string };

/** The `src` of a page, once the page has its address. */
export interface PageSrc extends ImportMeta {
  hardkopyPage?: PageAddress;
}

/** The addresses that a host's pages have now (internal/build/host.ts). */
export class PageAddresses {
  #byFile: ReadonlyMap<string, PageAddress> = new Map();
  #given: readonly PageSrc[] = [];

  /** The address of the page that's in a file, by the file's absolute path. */
  of(file: string): PageAddress | undefined {
    return this.#byFile.get(file);
  }

  /** Gives every page its address. Dev does this again after each edit, and a page that's
      no longer in the sitemap loses the one that it had. */
  give(pages: readonly { file: string; src: ImportMeta; page: PageAddress }[]): void {
    for (const src of this.#given) delete src.hardkopyPage;
    for (const { src, page } of pages) (src as PageSrc).hardkopyPage = page;
    this.#given = pages.map(({ src }) => src);
    this.#byFile = new Map(pages.map(({ file, page }) => [file, page]));
  }
}
