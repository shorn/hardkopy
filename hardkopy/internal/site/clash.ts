/* Refuses a site in which two things have the same address, or would end up as the
   same file. Without this, one of them silently replaces the other.

   Two names that differ only in capitals are one file on Windows and macOS, and two
   that differ only in how an accent is written are one on macOS. So they count as
   one everywhere. Otherwise a site could be built on one machine and not on
   another. */
import type { Published } from '#hardkopy/internal/site/site-model.ts';

/** A path in out/site/ that something needs: its own file, or a folder that the
    file is in. */
interface Claim {
  path: string;
  isFolder: boolean;
  by: Published;
}

export function refuseClashes(items: readonly Published[]): void {
  const byAddress = new Map<string, Published>();
  const byPath = new Map<string, Claim[]>();
  const clashes: string[] = [];
  for (const item of items) {
    const clash = findAddressClash(item, byAddress) ?? findFileClash(item, byPath);
    if (clash !== undefined) clashes.push(clash);
  }
  if (clashes.length > 0) {
    throw new Error(
      `two things can't be published in the same place — rename or remove one:\n  ${clashes.join('\n  ')}`,
    );
  }
}

function findAddressClash(item: Published, taken: Map<string, Published>): string | undefined {
  if (item.address === undefined) return undefined;
  const other = taken.get(item.address);
  if (other !== undefined) return `${other.name} and ${item.name} have the same address, ${item.address}`;
  taken.set(item.address, item);
  return undefined;
}

function findFileClash(item: Published, taken: Map<string, Claim[]>): string | undefined {
  for (const claim of claimsOf(item)) {
    const key = claim.path.toLowerCase().normalize('NFC');
    const others = taken.get(key) ?? [];
    // Also when that folder clashes itself. It was reported for the first file in it,
    // and the rest of its files are the same problem.
    if (others.some((other) => isSameFolder(claim, other))) continue;
    taken.set(key, [...others, claim]);
    const [first] = others;
    if (first !== undefined) return `${describe(first)}, and ${describe(claim)}${whyOne(first, claim)}`;
  }
  return undefined;
}

/** Why two paths are one, if that can't be seen. */
function whyOne({ path: a }: Claim, { path: b }: Claim): string {
  if (a === b) return '';
  if (a.toLowerCase() !== b.toLowerCase()) {
    return " — an accent is part of its letter in one name and a character of its own in the other, and macOS can't tell those names apart";
  }
  return " — Windows and macOS can't tell those names apart";
}

/** What a file needs, outermost folder first. */
function claimsOf(by: Published): Claim[] {
  const parts = by.file.split('/');
  return parts.map((_, i) => ({
    path: parts.slice(0, i + 1).join('/'),
    isFolder: i < parts.length - 1,
    by,
  }));
}

const isSameFolder = (a: Claim, b: Claim): boolean =>
  a.isFolder && b.isFolder && a.path === b.path;

const describe = ({ path, isFolder, by }: Claim): string =>
  isFolder ? `${by.name} needs the folder ${path}/` : `${by.name} is the file ${path}`;
