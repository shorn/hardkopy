/* Writes the site to out/site/, and is the only thing that does.

   The whole site is first written to out/site-next/, and only then replaces the
   last good one. So whatever is wrong with a file, such as one from public/ that
   can't be read, is found while the last good site is still there. After that,
   only the disk can go wrong, or another program that has one of the files open.

   The files are moved one at a time. Renaming the folder would be simpler, but
   Windows refuses that while a program has anything below the folder open, and a
   dev server does, because Vite watches everything under the root (vite 8.0.16). */
import { copyFile, mkdir, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import type { Published, SiteFile } from '#hardkopy/internal/site/site-model.ts';

/** One file of the finished site. */
export type OutputFile = Pick<Published, 'file'> & Pick<SiteFile, 'content'>;

/** Replaces whatever is in the folder with these files. */
export async function writeSite(siteDir: string, files: readonly OutputFile[]): Promise<void> {
  const nextDir = `${siteDir}-next`;
  await rm(nextDir, { recursive: true, force: true });
  try {
    for (const file of files) await writeFileOf(nextDir, file);
  } catch (err) {
    await rm(nextDir, { recursive: true, force: true });
    throw err;
  }
  try {
    await rm(siteDir, { recursive: true, force: true });
    for (const { file } of files) {
      const path = join(siteDir, file);
      await mkdir(dirname(path), { recursive: true });
      await rename(join(nextDir, file), path);
    }
  } catch (err) {
    throw new Error(
      `${siteDir} isn't a whole site now, because it couldn't be replaced — build again: ${(err as Error).message}`,
      { cause: err },
    );
  }
  await rm(nextDir, { recursive: true, force: true });
}

async function writeFileOf(dir: string, { file, content }: OutputFile): Promise<void> {
  const path = join(dir, file);
  try {
    await mkdir(dirname(path), { recursive: true });
    if ('text' in content) await writeFile(path, content.text, 'utf8');
    else await copyFile(content.copyOf, path);
  } catch (err) {
    throw new Error(`${file} can't be written: ${(err as Error).message}`, { cause: err });
  }
}
