/* Decides whether the built site, out/site/, is fit to deploy to GitHub Pages.
   When it isn't, this prints every reason and fails. The workflow
   /.github/workflows/deploy-doc-site.yml runs it between the build and GitHub's
   own upload, which doesn't happen when this fails.

   Why check a site whose build worked: a deploy replaces the whole live site, so
   an empty or broken output would take the site down.

   This uploads nothing itself, so it is safe to run on your own machine.

   It doesn't change the output either, because as far as is known GitHub Pages
   serves it correctly as it is. If that turns out to be wrong, fix it here and
   not in Hardkopy, which doesn't know what host a site is for.

   Run with: node script/deploy.ts */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { canonicalBase } from '#src/site.ts';

/** The whole script, in order. The only decision to stop is made here. */
function main(): void {
  const files = listSiteFiles();
  const reasons = findReasonsNotToDeploy(files);
  if (reasons.length > 0) stop(reasons);

  console.log(`fit to deploy to ${canonicalBase}/: ${files.length} files in ${siteDir}`);
}

/** Prints the reasons as errors and ends the script as failed. */
function stop(reasons: readonly string[]): never {
  for (const reason of reasons) console.error(`not fit to deploy: ${reason}`);
  process.exit(1);
}

// ---------------------------------------------------------------------------
// Listing: the files the build wrote.

const siteDir = resolve(import.meta.dirname, '..', 'out', 'site');

/** The path of every file in the output, relative to siteDir. A folder that
    doesn't exist lists as no files. */
function listSiteFiles(): string[] {
  if (!existsSync(siteDir)) return [];
  return readdirSync(siteDir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(siteDir, join(entry.parentPath, entry.name)));
}

// ---------------------------------------------------------------------------
// Refusing: the reasons not to deploy these files.

/** Why these files can't be deployed, one line per reason. Empty when they can
    be. */
function findReasonsNotToDeploy(files: readonly string[]): string[] {
  // The other checks would fail as well, and only bury the cause.
  if (files.length === 0) return [`${siteDir} holds no files. Run "npm run build" first.`];
  return [...checkForMissingFiles(files), ...checkForAnotherAddress(files)];
}

/** The files that GitHub Pages looks for by name, and what is wrong with the
    live site without each. */
const filesFoundByName = {
  'index.html': 'there would be no home page',
  '404.html': "a wrong URL would get GitHub's own error page",
};

function checkForMissingFiles(files: readonly string[]): string[] {
  return Object.entries(filesFoundByName)
    .filter(([name]) => !files.includes(name))
    .map(([name, consequence]) => `${name} is missing, so ${consequence}.`);
}

/* The output works only at the address it was built for, because the folder in
   that address is in every URL. Nothing else reports a site that was built for
   another one. sitemap.xml is where to look: the build writes the address there
   in full, and writes no sitemap.xml when it isn't given an address. */
function checkForAnotherAddress(files: readonly string[]): string[] {
  const sitemap = files.includes('sitemap.xml')
    ? readFileSync(join(siteDir, 'sitemap.xml'), 'utf8')
    : '';
  if (sitemap.includes(`<loc>${canonicalBase}/</loc>`)) return [];
  return [
    `the site wasn't built for ${canonicalBase}, so its links would be broken there. ` +
      'Check that script/build.ts passes on canonicalBase, and run "npm run build" again.',
  ];
}

// The call comes last because main uses the constants declared above.
main();
