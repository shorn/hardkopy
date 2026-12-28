/* Defect: the site bundle is hand-written rather than built by
   bundle(import.meta, …), so its identity is a url the build cannot turn into a
   file it can compile. The literal satisfies Bundle, so this is a valid program;
   internal/entries.ts is where the url stops being plausible. */
import type { ReactNode } from 'react';
import type { Bundle } from '#hardkopy/declaration/bundle.ts';
import type { BundleAssets, Sitemap } from '#hardkopy/declaration/sitemap.ts';

interface Metadata {
  title: string;
}

const remoteBundle: Bundle = { url: 'https://cdn.example.com/bundle.js', islands: {} };

const layout = (body: ReactNode, metadata: Metadata, assets: BundleAssets): ReactNode => (
  <html lang="en">
    <head>
      <title>{metadata.title}</title>
    </head>
    <body>
      {body}
      {assets.scripts.map((src) => (
        <script key={src} type="module" src={src} />
      ))}
    </body>
  </html>
);

export default {
  pages: [
    { route: '/', src: import.meta, metadata: { title: 'Remote bundle' }, body: () => <h1>remote</h1> },
  ],
  layout,
  bundle: remoteBundle,
} satisfies Sitemap<Metadata>;
