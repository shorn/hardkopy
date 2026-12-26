/* The positive control for the reference system: every admitted link form on
   one small site, building clean through the render-time resolution and the
   compose audit. Routes derive from dirs (pageRoot); one/'s prose carries the
   md forms — a file link, a dir link, a rooted route link, a fragment link,
   an external link — and the home body carries the typed routeTo idiom plus a
   raw-but-valid string href, the audit's own positive case. The shell calls
   routeTo itself, which a component in the shell isn't needed for. */
import type { ReactNode } from 'react';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';
import { routeTo } from '#hardkopy/build-library/route.ts';
import { md } from './md-vocabulary.tsx';
import oneBody, { src as oneSrc } from './one/index.tsx';
import twoBody, { src as twoSrc } from './two/index.tsx';

interface Metadata {
  title: string;
}

const shell = (body: ReactNode, metadata: Metadata): ReactNode => (
  <html lang="en">
    <head>
      <title>{metadata.title}</title>
      <link rel="help" href={routeTo(twoSrc)} />
    </head>
    <body>{body}</body>
  </html>
);

const Home = () => (
  <>
    <h1>Linked</h1>
    <a id="one-link" href={routeTo(oneSrc)}>one, typed</a>
    <a id="two-link" href="/two">two, raw but valid</a>
    {md`Also [two](/two "the second page") from a template, title and all.`}
  </>
);

export default {
  pageRoot: new URL('.', import.meta.url).href,
  pages: [
    { src: import.meta, metadata: { title: 'Home' }, body: Home },
    { src: oneSrc, metadata: { title: 'One' }, body: oneBody },
    { src: twoSrc, metadata: { title: 'Two' }, body: twoBody },
  ],
  shell,
} satisfies Sitemap<Metadata>;
