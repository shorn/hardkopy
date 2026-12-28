/* Two pages, and one of them has an island:
   - / has none, so it must fetch no script
   - /widget has one, so it fetches scripts, and it lists a stylesheet

   Both pages reference public/kopi.svg, so the zero-failed-requests claim
   covers something check-stylesheet.ts does not check. Both also carry typed image
   imports — photo.png through its url export, anim.gif through its default
   (over the inline limit, so a URL) — so the same claim covers the image
   pipeline's emitted files, dev/build parity covers their URLs, and the gif
   is what the artifact family reads its content-type off. */
import type { ReactNode } from 'react';
import type { PageAssets, Sitemap } from '#hardkopy/declaration/sitemap.ts';
import anim from './anim.gif';
import { url as photoUrl } from './photo.png';
import widgetBody, { src as widgetSrc, stylesheets as widgetStylesheets } from './widget/index.tsx';

interface Metadata {
  title: string;
}

const layout = (body: ReactNode, metadata: Metadata, assets: PageAssets): ReactNode => (
  <html lang="en">
    <head>
      <meta charSet="utf-8" />
      <title>{metadata.title}</title>
      {assets.stylesheets.map((href) => (
        <link key={href} rel="stylesheet" href={href} />
      ))}
    </head>
    <body>
      <nav>
        <a href="/">Home</a>
        <a href="/widget">Widget</a>
      </nav>
      <img src="/kopi.svg" alt="" width="16" height="16" />
      <img id="photo" src={photoUrl} alt="" width="1" height="1" />
      <img id="anim" src={anim} alt="" width="1" height="1" />
      <main>{body}</main>
    </body>
  </html>
);

const Home = () => (
  <>
    <h1>Plain page</h1>
    <p>Nothing on this page opts into JavaScript.</p>
  </>
);

export default {
  pages: [
    { route: '/', src: import.meta, metadata: { title: 'Plain' }, body: Home },
    { route: '/widget', src: widgetSrc, metadata: { title: 'Widget' }, body: widgetBody, stylesheets: widgetStylesheets },
  ],
  layout,
  siteUrls: ['https://island.example', 'https://site.example/docs'],
} satisfies Sitemap<Metadata>;
