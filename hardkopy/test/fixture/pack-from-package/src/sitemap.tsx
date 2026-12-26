/* The page's pack comes from an installed package. The test installs it, because git
   ignores every node_modules. The props of its island have HTML in them, with a
   quote that's escaped already. The island next to it is written by hand, and its
   props aren't JSON. The browser only logs that. */
import type { ReactNode } from 'react';
import consentPack from 'acme-consent/pack';
import { Island } from '#hardkopy/build-library/island.tsx';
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
    {
      route: '/',
      src: import.meta,
      metadata: { title: 'Pack from a package' },
      body: () => (
        <>
          <Island name="Consent" props={{ html: '<p>Press &quot;Allow&quot;.</p>' }}>
            not started
          </Island>
          <div className="island" data-island="Consent" data-props="" />
        </>
      ),
      pack: consentPack,
    },
  ],
  shell,
  pack: sitePack,
} satisfies Sitemap<Metadata>;
