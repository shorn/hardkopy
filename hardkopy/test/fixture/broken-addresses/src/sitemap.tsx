/* One deliberate defect, in every place and every form that it can have: an address
   that leads nowhere. The checks (internal/check/check.ts) refuse them all at once.

   The site is published in a folder of its domain, and somewhere else at the root. */
import type { ReactNode } from 'react';
import type { PageAssets, Sitemap } from '#hardkopy/declaration/sitemap.ts';
import siteCss from './chrome.css';
import sectionBody, { src as sectionSrc } from './section/index.tsx';

interface Metadata {
  head?: string;
}

const layout = (body: ReactNode, { head = '' }: Metadata, assets: PageAssets): ReactNode => (
  <html lang="en">
    <head dangerouslySetInnerHTML={{ __html: head + stylesheets(assets) }} />
    <body>
      {body}
      <a href="/docs/in-the-layout">on every page</a>
    </body>
  </html>
);

const stylesheets = (assets: PageAssets): string =>
  assets.stylesheets.map((href) => `<link rel="stylesheet" href="${href}">`).join('');

/* Everywhere that a page has addresses. */
const head = `
<link rel="canonical" href="https://kopi.example/docs/canonical">
<link rel="preload" as="image" imagesrcset="/docs/preload.png 2x">
<meta property="og:image" content="https://test.kopi.example/og.png">
<meta property="og:url" content="/docs/og-url">
<meta property="og:audio" content="/docs/og-audio">
<meta property="og:video" content="/docs/og-video">
<meta property="og:video:secure_url" content="/docs/og-video-secure-url">
<meta name="twitter:image:src" content="/docs/twitter-image-src">
<meta name="twitter:player" content="/docs/twitter-player">
<meta name="twitter:player:stream" content="/docs/twitter-player-stream">
<meta http-equiv="refresh" content="5; url='/docs/refresh'">
<style>@import "/docs/import.css"; p { background: url(/docs/style.png); }</style>`;

const places = `
<img src="/docs/logoo.svg" srcset="data:,x 1x, /docs/srcset.png 2x" alt="">
<script src="/docs/script.js"></script> <iframe src="/docs/frame"></iframe>
<video poster="/docs/poster.png"></video> <object data="/docs/object.pdf"></object>
<form action="/docs/submit"><button formaction="/docs/formaction">go</button></form>
<map name="m"><area href="/docs/area" alt=""></map>
<template><i id="template"></i></template>
<input name="field">
<svg><use xlink:href="/docs/sprite.svg#icon"></use></svg>
<div style="background: url('/docs/inline (1).png')"></div>`;

/* Every way for a link to be wrong. */
const links = [
  'nope',
  './sectoin',
  '../outside',
  '/section',
  '/docs',
  '/docs/section/',
  '/docs/demo/',
  '/docs/demo/v5/index.html',
  '/docs//section',
  '/docs/section.html',
  '/docs/src/section',
  '/docs/old',
  '/docs/section#abcent',
  '?page=2#absent',
  '#template',
  '#field',
  'https://kopi.example/docs/nope',
  'http://test.kopi.example/nope',
  '//test.kopi.example/old',
  'https://test.kopi.example/section#absent',
  '/docs/100%.svg',
  '/docs/50%off',
  '/docs/assets/image/photo-0badcafe.png',
  'htps://github.com',
  'hptts://github.com',
  'https:/github.com',
  'https:github.com',
  'https:///github.com',
  'https://git hub.com',
  'ttps://github.com',
  'localhost:4173/x',
  'github.com/shorn',
  'www.github.com',
  '/docs/section\u00a0',
];

const Home = () => (
  <>
    <div dangerouslySetInnerHTML={{ __html: places }} />
    {links.map((href) => (
      <a key={href} href={href}>
        {href}
      </a>
    ))}
  </>
);

export default {
  siteUrls: ['https://kopi.example/docs', 'https://test.kopi.example'],
  externalUrls: { api: 'api/contact', github: 'https:/github.com' },
  pages: [
    { route: '/', src: import.meta, metadata: { head }, body: Home },
    { route: '/section', src: sectionSrc, metadata: { head: '<base href="/docs/" target="_self">' }, body: sectionBody },
  ],
  layout,
  stylesheets: [siteCss],
  feeds: [
    {
      path: '/feed.atom',
      title: 'feed',
      author: 'author',
      entries: ['https://test.kopi.example/nope', 'section', 'sectoin', '/section#abcent', 'https://git hub.com'].map((link) => ({
        title: link,
        link,
        updated: '2026-01-01',
      })),
    },
  ],
  redirects: [{ from: '/old', to: '/section' }],
  notFound: { src: import.meta, metadata: {}, body: () => <a href="section">a relative address</a> },
} satisfies Sitemap<Metadata>;
