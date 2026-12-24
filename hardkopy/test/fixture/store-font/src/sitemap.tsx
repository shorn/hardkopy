/* An ordinary one-page site whose store/ holds the one font its stylesheet
   references. The test names the store, so prepare mirrors it into out/asset-root/
   — where src/chrome.css's url() points — the positive counterpart of the
   absent-store refusal. */
import type { ReactNode } from 'react';
import type { PackAssets, Sitemap } from '#hardkopy/declaration/sitemap.ts';
import sitePack from './pack.ts';

interface Metadata {
  title: string;
}

const shell = (body: ReactNode, metadata: Metadata, assets: PackAssets): ReactNode => (
  <html lang="en">
    <head>
      <title>{metadata.title}</title>
      {assets.stylesheets.map((href) => (
        <link key={href} rel="stylesheet" href={href} />
      ))}
    </head>
    <body>{body}</body>
  </html>
);

export default {
  pages: [
    { route: '/', src: import.meta, metadata: { title: 'Store font' }, body: () => <h1>staged</h1> },
  ],
  shell,
  pack: sitePack,
} satisfies Sitemap<Metadata>;
