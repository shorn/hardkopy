/* Publishes a file in src/, whatever kind it is:

     import plan from './plan.dwg';
     <a href={publishAsIs(plan)}>Download the plan</a>

   Hardkopy doesn't do that by itself for a kind that it doesn't know, because it could be
   source code. An image needs none of this. Importing it is enough.

   This only works while the site is built. Code that runs in the browser gets the address as a
   prop of its island. */
import type { ImportedFile } from '#hardkopy/declaration/imported-file.ts';
import type { AddressedFile } from '#hardkopy/internal/source/unknown-kind.ts';

/** Has the build publish the file without changing it, and gives the address that it has on the
    site. The name in that has a hash, so a browser can keep the file for as long as it likes. A
    file that needs its exact name belongs in public/.

    Pass the import itself, as in `publishAsIs(plan)`. The build reads your code to find out
    which files these are, so it doesn't find one that's in a list or another variable. */
export function publishAsIs(file: ImportedFile): string {
  const { kind, address } = file as AddressedFile;
  if (kind !== 'imported-file') {
    throw new Error(
      `publishAsIs was given ${JSON.stringify(file)}, and it takes what you import from a file in src/ — ` +
        'an import of an image, or of a file in public/, is the address already',
    );
  }
  return address;
}
