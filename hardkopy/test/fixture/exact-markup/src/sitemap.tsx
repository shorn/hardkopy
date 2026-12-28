/* A page made of what is easily lost when HTML is read into a tree and written
   again (internal/page-tree.ts), and of text that only looks like elements. The
   checks refuse this page if they take that text for an island container or for
   a link. */
import type { ReactNode } from 'react';
import type { BundleAssets, Sitemap } from '#hardkopy/declaration/sitemap.ts';
import { ExactIsland } from './island/ExactIsland';
import exactBundle from './island/bundle.ts';

interface Metadata {
  title: string;
}

/* The description comes after the noscript. A parser that takes scripts to be off
   ends the head at the <img>, and puts the description in the body. */
const layout = (body: ReactNode, metadata: Metadata, assets: BundleAssets): ReactNode => (
  <html lang="en">
    <head>
      <meta charSet="utf-8" />
      <title>{metadata.title}</title>
      <noscript>
        <img src="data:," alt="" />
      </noscript>
      <style>{'main > p::before { content: "<&"; }'}</style>
      <script dangerouslySetInnerHTML={{ __html: 'window.link = \'<a href="/nowhere">&amp;</a>\';' }} />
      <meta name="description" content="after the noscript" />
    </head>
    <body>
      <main>{body}</main>
      {assets.scripts.map((src) => (
        <script key={src} type="module" src={src} />
      ))}
    </body>
  </html>
);

const Home = () => (
  <>
    <h1>Exact markup</h1>
    <pre id="sample">{'\n<a href="/nowhere"> &amp; data-island="Nobody"'}</pre>
    <select
      dangerouslySetInnerHTML={{
        __html: '<button>choose</button><option>one</option>',
      }}
    />
    <noscript>
      <select
        dangerouslySetInnerHTML={{
          __html: '<button>choose without scripts</button><option>one</option>',
        }}
      />
    </noscript>
    <textarea id="field" defaultValue={'\nsecond line'} />
    <template>
      <pre>{'\ninert'}</pre>
      <select dangerouslySetInnerHTML={{ __html: '<button>inert</button>' }} />
    </template>
    <ExactIsland />
  </>
);

export default {
  pages: [
    { route: '/', src: import.meta, metadata: { title: 'Exact' }, body: Home, bundle: exactBundle },
  ],
  layout,
  siteUrls: ['https://example.com/docs'],
  // The address in the island's template (Exact.tsx).
  externalUrls: { absent: '/docs/absent.png' },
} satisfies Sitemap<Metadata>;
