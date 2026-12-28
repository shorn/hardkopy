/* A site that uses files from public/ in every way that it can: in links, one of
   which has a space in it, in its stylesheet (chrome.css), and by importing them. */
import type { ReactNode } from 'react';
import type { BundleAssets, Sitemap } from '#hardkopy/declaration/sitemap.ts';
import logo from '/logo.svg';
import myLogo from '/my logo.svg';
import photo from '/photo.png';
import siteBundle from './bundle.ts';

interface Metadata {
  title: string;
}

const layout = (body: ReactNode, metadata: Metadata, assets: BundleAssets): ReactNode => (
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

const Home = () => (
  <>
    <a href="/my%20logo.svg">my logo.svg</a>
    <a href="/logo.svg">logo.svg</a>
    <img alt="logo" src={logo} />
    <img alt="my logo" src={myLogo} />
    <img alt="photo" src={photo} />
  </>
);

export default {
  pages: [{ route: '/', src: import.meta, metadata: { title: 'Home' }, body: Home }],
  layout,
  bundle: siteBundle,
} satisfies Sitemap<Metadata>;
