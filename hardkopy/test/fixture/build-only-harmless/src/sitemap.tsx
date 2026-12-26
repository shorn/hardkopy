/* Code that only works while the site is being built, in two places from where no
   browser ever gets it. Nothing is wrong with either:
   - the site's pack has no islands. It imports a page and the footer for their
     styles, and both have markdown
   - the island on the signup page imports routeTo and a page, but only while the
     site is being built
   The island also starts a web worker, whose script has to be on the site. */
import type { ReactNode } from 'react';
import type { PackAssets, Sitemap } from '#hardkopy/declaration/sitemap.ts';
import { Footer } from './Footer.tsx';
import sitePack from './pack.ts';
import * as help from './signup/help/index.tsx';
import * as signup from './signup/index.tsx';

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
      <Footer />
      {assets.scripts.map((src) => (
        <script key={src} type="module" src={src} />
      ))}
    </body>
  </html>
);

export default {
  pageRoot: new URL('.', import.meta.url).href,
  pages: [signup, help],
  shell,
  pack: sitePack,
} satisfies Sitemap<Metadata>;
