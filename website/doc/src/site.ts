/* The site's facts. The scripts import this file on bare node, so it can only
   import what node itself can load, and that rules out .tsx files. */
export const siteTitle = 'Hardkopy';
export const repoUrl = 'https://github.com/shorn/hardkopy';

/** Module path of the sitemap, relative to the site's root. */
export const sitemap = 'src/sitemap.tsx';

export const highlight = { theme: 'github-dark', langs: ['ini', 'json', 'tsx'] };
