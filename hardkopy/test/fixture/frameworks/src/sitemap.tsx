/* Three bundles, two frameworks, one site — the fixture for design/goal.md's
   "choices co-exist". The layout carries a vanilla chrome island so every
   page loads the site bundle plus its own; /react and /preact each
   declare a counter in a different framework. */
import type { ReactNode } from 'react';
import type { BundleAssets, Sitemap } from '#hardkopy/declaration/sitemap.ts';
import { Island } from '#hardkopy/build-library/island.tsx';
import siteBundle from './bundle.ts';
import reactBody, { src as reactSrc } from './react/index.tsx';
import reactBundle from './react/bundle.ts';
import preactBody, { src as preactSrc } from './preact/index.tsx';
import preactBundle from './preact/bundle.ts';

interface Metadata {
  title: string;
}

const layout = (body: ReactNode, metadata: Metadata, assets: BundleAssets): ReactNode => (
  <html lang="en">
    <head>
      <meta charSet="utf-8" />
      <title>{metadata.title}</title>
      {assets.stylesheets.map((href) => (
        <link key={href} rel="stylesheet" href={href} />
      ))}
    </head>
    <body>
      <header>
        <Island name={'Chrome' satisfies keyof typeof siteBundle.islands}>
          <button type="button">chrome</button>
        </Island>
      </header>
      <main>{body}</main>
      {assets.scripts.map((src) => (
        <script key={src} type="module" src={src} />
      ))}
    </body>
  </html>
);

export default {
  pages: [
    { route: '/react', src: reactSrc, metadata: { title: 'React' }, body: reactBody, bundle: reactBundle },
    { route: '/preact', src: preactSrc, metadata: { title: 'Preact' }, body: preactBody, bundle: preactBundle },
  ],
  layout,
  bundle: siteBundle,
} satisfies Sitemap<Metadata>;
