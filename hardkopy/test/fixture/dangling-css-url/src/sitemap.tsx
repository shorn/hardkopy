/* Defect: the site's stylesheet references a font that does not exist
   (src/chrome.css). Everything else is an ordinary one-page site. */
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
    { route: '/', src: import.meta, metadata: { title: 'Dangling css url' }, body: () => <h1>styled</h1> },
  ],
  layout,
  stylesheets: [siteCss],
} satisfies Sitemap<Metadata>;
