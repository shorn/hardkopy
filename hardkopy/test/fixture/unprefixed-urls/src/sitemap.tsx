/* One deliberate defect, in every place that it can be. Each URL on this page
   starts with `/`, and none has a prefix. That is right for a site at the root of
   its domain, and the test builds this one for https://site.example/docs.
   internal/link-audit.ts refuses at compose, and lists them all, but not the
   description, which only looks like a URL. */
import type { ReactNode } from 'react';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';

interface Metadata {
  title: string;
}

const shell = (body: ReactNode, metadata: Metadata): ReactNode => (
  <html lang="en">
    <head>
      <title>{metadata.title}</title>
      <link rel="icon" href="/icon.svg" />
      <link rel="preload" as="image" imageSrcSet="/preload.png 2x" />
      <meta property="og:image" content="/share.png" />
      <meta httpEquiv="refresh" content="0;url=/next" />
      <meta name="description" content="/etc/hosts" />
    </head>
    <body>{body}</body>
  </html>
);

const Home = () => (
  <>
    <img src="/photo.png" srcSet="/photo-large.png 2x" alt="" />
    <video poster="/poster.png" />
    <div style={{ backgroundImage: "url('/paper.png')" }} />
    <form action="/send">
      <button formAction="/send-draft">Send as a draft</button>
    </form>
    <object data="/map.pdf" />
    <blockquote cite="/source">quoted</blockquote>
    <svg>
      <use xlinkHref="/icons.svg#star" />
    </svg>
  </>
);

export default {
  pages: [{ route: '/', src: import.meta, metadata: { title: 'Unprefixed' }, body: Home }],
  shell,
} satisfies Sitemap<Metadata>;
