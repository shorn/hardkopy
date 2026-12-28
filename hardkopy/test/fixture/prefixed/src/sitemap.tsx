/* A clean site in a folder of its domain. It is built for
   https://site.example/docs, an address that the test passes, so its prefix is
   /docs. It has one of every URL that a prefix matters to:
   - typed by an author, so written here with the prefix: the link to
     /docs/widget and the header's background, both below, and the rooted links
     in help/prose.md
   - put together from Vite's BASE_URL, which is the prefix with a slash after
     it: the icon, here and in the widget's island
   - written by the build: routeTo's links, the relative link in help/prose.md,
     the photo, the import of public/icon.svg, both bundles' files, the css url(), what the widget's island
     loads, the redirect, the feed and the notFound page's link */
import type { ReactNode } from 'react';
import icon from '/icon.svg';
import type { BundleAssets, Sitemap } from '#hardkopy/declaration/sitemap.ts';
import { routeTo } from '#hardkopy/build-library/route.ts';
import dot from './dot.jpg';
import helpBody, { src as helpSrc } from './help/index.tsx';
import mailBody, { src as mailSrc } from './help/mail/index.tsx';
import siteBundle from './bundle.ts';
import { url as photoUrl } from './photo.png';
import widgetBody, { src as widgetSrc } from './widget/index.tsx';
import widgetBundle from './widget/island/bundle.ts';

interface Metadata {
  title: string;
}

const home = import.meta;

const Nav = () => (
  <nav>
    <a href={routeTo(home)}>Home</a>
    <a href={routeTo(helpSrc)}>Help</a>
    <a href="/docs/widget">Widget</a>
  </nav>
);

const layout = (body: ReactNode, metadata: Metadata, assets: BundleAssets): ReactNode => (
  <html lang="en">
    <head>
      <meta charSet="utf-8" />
      <title>{metadata.title}</title>
      <link rel="icon" href={`${import.meta.env.BASE_URL}icon.svg`} />
      {assets.stylesheets.map((href) => (
        <link key={href} rel="stylesheet" href={href} />
      ))}
    </head>
    <body>
      <header style={{ backgroundImage: "url('/docs/icon.svg')" }}>Prefixed</header>
      <Nav />
      <img id="photo" src={photoUrl} alt="" width="1" height="1" />
      <img id="icon" src={icon} alt="" width="1" height="1" />
      {/* dot.jpg is small enough to be a data: URI, which has a comma in it and,
          for a jpeg, a `/` after the comma. It is still one URL of the two. */}
      <img srcSet={`${dot} 1x, ${photoUrl} 2x`} alt="" width="1" height="1" />
      <main>{body}</main>
      {assets.scripts.map((src) => (
        <script key={src} type="module" src={src} />
      ))}
    </body>
  </html>
);

export default {
  pages: [
    { route: '/', src: home, metadata: { title: 'Home' }, body: () => <h1>prefixed home</h1> },
    { route: '/help', src: helpSrc, metadata: { title: 'Help' }, body: helpBody },
    { route: '/help/mail', src: mailSrc, metadata: { title: 'Mail' }, body: mailBody },
    { route: '/widget', src: widgetSrc, metadata: { title: 'Widget' }, body: widgetBody, bundle: widgetBundle },
  ],
  layout,
  siteUrls: ['https://site.example/docs', 'https://example.com/docs'],
  bundle: siteBundle,
  redirects: [{ from: '/old-help', to: '/help' }],
  feeds: [
    {
      path: '/feed.atom',
      title: 'Prefixed',
      author: 'Fixture Author',
      entries: [{ title: 'Help', link: '/help', updated: '2026-01-05' }],
    },
  ],
  notFound: {
    src: import.meta,
    metadata: { title: 'Not found' },
    body: () => (
      <>
        <h1>prefixed not found</h1>
        <a href={routeTo(home)}>Go home</a>
      </>
    ),
  },
} satisfies Sitemap<Metadata>;
