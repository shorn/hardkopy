/* The site's facts. The scripts import this file on bare node, so it can only
   import what node itself can load, and that rules out .tsx files. */
export const siteTitle = 'Hardkopy';
export const repoUrl = 'https://github.com/shorn/hardkopy';

/** Where the site is published. Its folder, /hardkopy, is in front of every URL
    of the site, so the built site works at this address and at no other
    (src/page/design/website-lifecycle/website-lifecycle.md, "A site in a folder
    of its domain"). */
export const canonicalBase = 'https://shorn.github.io/hardkopy';

/** Module path of the sitemap, relative to the consumer-project's root. */
export const sitemap = 'src/sitemap.tsx';

export const highlight = { theme: 'github-dark', langs: ['ini', 'json', 'ts', 'tsx'] };
