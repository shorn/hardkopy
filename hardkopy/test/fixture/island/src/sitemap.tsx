/* Two pages and no site pack, which is what makes both halves of "no
   JavaScript unless a level opts in" observable from one artifact:
   - / declares nothing, so its lineage is empty and it must fetch no script
   - /widget declares its own pack, so it fetches that pack and its stylesheet

   Neither page declares a route: both derive from their dirs under pageRoot —
   the home page from the sitemap module's own dir (pageRoot itself → '/'),
   the widget page from widget/ — so this fixture is also the live exercise of
   route derivation (internal/routes.ts).

   Both pages reference public/kopi.svg, so the zero-failed-requests claim
   covers something css-refs.ts does not check. Both also carry typed image
   imports — photo.png through its url export, anim.gif through its default
   (over the inline limit, so a URL) — so the same claim covers the image
   pipeline's emitted files, dev/build parity covers their URLs, and the gif
   is what the artifact family reads its content-type off. */
import type { ReactNode } from 'react';
import type { PackAssets, Sitemap } from '#hardkopy/declaration/sitemap.ts';
import anim from './anim.gif';
import { url as photoUrl } from './photo.png';
import widgetBody, { src as widgetSrc } from './widget/index.tsx';
import widgetPack from './widget/island/pack.ts';

interface Metadata {
  title: string;
}

const shell = (body: ReactNode, metadata: Metadata, assets: PackAssets): ReactNode => (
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
      {assets.scripts.map((src) => (
        <script key={src} type="module" src={src} />
      ))}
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
  pageRoot: new URL('.', import.meta.url).href,
  pages: [
    { src: import.meta, metadata: { title: 'Plain' }, body: Home },
    { src: widgetSrc, metadata: { title: 'Widget' }, body: widgetBody, pack: widgetPack },
  ],
  shell,
} satisfies Sitemap<Metadata>;
