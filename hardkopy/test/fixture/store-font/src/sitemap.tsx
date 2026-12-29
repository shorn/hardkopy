/* An ordinary one-page site whose store/ holds the one font its stylesheet
   references. The test names the store, so prepare mirrors it into out/asset-root/
   — where src/chrome.css's url() points — the positive counterpart of the
   absent-store refusal. */
import type { ReactNode } from 'react';
import type { PageAssets, Sitemap } from '#hardkopy/declaration/sitemap.ts';
import siteCss from './chrome.css';

interface Metadata {
  title: string;
}

const layout = (body: ReactNode, metadata: Metadata, assets: PageAssets): ReactNode => (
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
  layout,
  stylesheets: [siteCss],
} satisfies Sitemap<Metadata>;
