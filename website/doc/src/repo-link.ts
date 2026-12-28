/* A check of the site's own. The build can't tell whether a link to another website is
   broken, but many of this site's links to GitHub are to files of this repo, and those
   are here to look at. */
import { existsSync } from 'node:fs';
import { eachLink } from 'hardkopy/declaration/transform';
import { repoUrl } from '#src/site.ts';

const repo = new URL('../../../', import.meta.url);
/** The address of a file or a folder on the main branch, with its path in the repo. */
const fileOnMain = new RegExp(`^${repoUrl}/(?:blob|tree)/main/([^?#]*)`);

export const checkRepoLinks = eachLink(({ url }) => {
  const [, path] = fileOnMain.exec(url.href) ?? [];
  if (path === undefined || existsSync(new URL(path, repo))) return undefined;
  return `leads to ${path}, which isn't in the repo`;
});
