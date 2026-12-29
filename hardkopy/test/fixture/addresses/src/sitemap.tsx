/* A clean site whose pages and stylesheets have every kind of address that a real
   site has. A build that refuses this one has a false alarm in it.

   It's published at three addresses, one of which is in a folder of another. One of its
   other parts, the API, is built by something else. */
import type { ReactNode } from 'react';
import clip from '/clip.mp4';
import { islandStarter, pageScriptStart } from '#hardkopy/browser/island-starter.ts';
import { Island } from '#hardkopy/build-library/island.tsx';
import { PageScript } from '#hardkopy/build-library/page-script.tsx';
import type { PageAssets, Sitemap } from '#hardkopy/declaration/sitemap.ts';
import cafeBody, { src as cafeSrc } from './cafe/index.tsx';
import dotInline from './dot.svg?inline';
import dot from './dot.svg?url';
import empty from './empty.txt?raw';
import { externalUrls } from './external-url.ts';
import guideBody, { src as guideSrc } from './guide/index.tsx';
import partBody, { src as partSrc } from './guide/part/index.tsx';
import note from './note.txt?raw';
import odd, { url as oddUrl } from './100% #1 (new).svg';
import siteCss from './chrome.css';
import { play } from './play.ts';

interface Metadata {
  /** Raw HTML, because React would leave some of it out or write it differently. */
  head?: string;
}

const layout = (body: ReactNode, { head = '' }: Metadata, assets: PageAssets): ReactNode => (
  <html lang="en">
    <head dangerouslySetInnerHTML={{ __html: '<meta charset="utf-8">' + head + stylesheetTags(assets) }} />
    <body>{body}</body>
  </html>
);

const stylesheetTags = ({ stylesheets }: PageAssets): string =>
  stylesheets.map((href) => `<link rel="stylesheet" href="${href}">`).join('');

const homeHead = `
<title>Addresses</title>
<link rel="canonical" href="https://kopi.example">
<link rel="alternate" hreflang="en" href="https://test.kopi.example/guide">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="dns-prefetch" href="//fonts.gstatic.com">
<link rel="manifest" href="/site.webmanifest">
<link rel="icon" href="data:,">
<link rel="stylesheet" href="/old/style.css?v=2">
<link rel="preload" as="image" href="/logo.svg" imagesrcset="/logo.svg 1x, /logo.svg?big 2x">
<meta name="description" content="/ is the home page, and https:/x is a mistake">
<meta property="og:url" content="https://kopi.example/">
<meta property="og:image" content="https://test.kopi.example/logo.svg">
<meta property="og:image:alt" content="logo">
<meta name="twitter:site" content="@kopi">
<meta name="msapplication-config" content="/not-checked.xml">
<meta http-equiv="refresh" content="300; URL='/guide'">
<meta http-equiv="refresh" content="300">
<style>
  /* url(/in-a-comment.svg) */
  @import "/old/style.css";
  p::before { content: "url(/in-a-string.svg)"; background: url("/a(b).svg"), url( /a\\(b\\).svg ); }
  p { background: url(/caf\\e9.svg), url('data:image/svg+xml,<svg fill="url(#g)"/>'); }
</style>`;

const homeBody = `
<a href="mailto:me@kopi.example">m</a> <a href="tel:+61 7 1234">t</a> <a href="sms:123">s</a>
<a href="javascript:void(0)">j</a> <a href="blob:https://kopi.example/1-2">b</a>
<a href="ssh://git@example.com/x.git">ssh</a> <a href="vscode://file/x">v</a> <a href="ftp://ftp.example.com/x">f</a> <a href="rtsp://x/y">r</a>
<a href="https://github.com">g</a> <a href="HTTPS://GitHub.com/a/../b?c=d#e">g</a>
<a href="http://localhost:3000/x">l</a> <a href="http://127.0.0.1:8080">i</a>
<a href="http://[::1]:8080/">6</a> <a href="http://wiki/page">w</a> <a href="//cdn.example.com/x">c</a>
<a href="https://münchen.example/straße">i</a> <a href="https://xn--mnchen-3ya.example/">i</a>
<a href="https://user:pass@example.com:8443/a_b/(c)?q=a b&r[]=1">o</a> <a href="https://a_b.example.com">u</a>
<a href="https://kopi.example.evil.example/nope">another site</a>
<a href="https://kopi.example:8443/admin">another port</a>
<a href="">here</a> <a href="#">top</a> <a href="#Top">top</a> <a href="#¿why?">id</a> <a href="#caf%C3%A9">id</a> <a href="#café">id</a>
<a href="#:~:text=words">text</a> <a href="#old-name">name</a> <a href="?page=2">query</a>
<a href="/guide?page=2#part">guide</a> <a href="guide">guide</a> <a href="./guide/part">part</a>
<a href="https://kopi.example/guide#part">full</a> <a href="http://test.kopi.example/guide">full</a>
<a href="https://kopi.example/next">in a folder</a> <a href="https://kopi.example/next/guide#part">in a folder</a>
<a href="/sitemap.xml">sitemap</a>
<a href="//kopi.example/guide">full</a> <a href=" /guide ">spaces</a> <a href="/guide/../guide">dots</a>
<a href="/caf%C3%A9">escaped</a> <a href="/café">not</a> <a href="/caf%C3%A9.svg">escaped</a> <a href="/café.svg">not</a>
<a href="/verify.html">public</a> <a href="/api/contact?to=me">external</a> <a href="https://test.kopi.example/api/contact">external</a>
<map name="m"><area href="/guide" alt=""></map>
<h2 id="café">id</h2> <h2 id="¿why?">id</h2> <a name="old-name"></a>
<img src="/logo.svg" srcset="data:image/png;base64,iVBO/Rw0= 1x, /logo.svg 2x,/a(b).svg 3x" alt="">
<img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" alt=""> <img src="logo.svg#view" alt="">
<picture><source srcset="/logo.svg, logo.svg 2x"><img src="//cdn.example.com/x.png" alt=""></picture>
<video src="/logo.svg#t=10,20" poster="/logo.svg"><track src="/logo.svg"></video> <iframe src="about:blank"></iframe>
<object data="/logo.svg"></object> <blockquote cite="The Mythical Man-Month, page 14">q</blockquote>
<form action=""></form> <form action="${externalUrls.contactApi}"><button formaction="/guide">go</button></form>
<svg><defs><linearGradient id="g"></linearGradient></defs><use href="#g"></use><use xlink:href="/logo.svg#icon"></use>
  <use href="#from-a-script"></use><path fill="url(#g)" style="stroke:url(#from-a-library)"></path></svg>
<my-chart src="/logo.svg" data="1,2" action="zoom"></my-chart> <div data-path="/nowhere" title="./nowhere">not addresses</div>
<template><a id="café" href="{{url}}"><img src="/item/{{id}}.png" alt=""></a><i data-island="{{name}}"></i></template>
<my-tab><template shadowrootmode="open"><b id="tab"><a href="/guide">1</a></b></template></my-tab>
<my-tab id="tab"><template shadowrootmode="open"><b id="tab"><a href="/not-checked">2</a></b></template></my-tab>
<div style="background:url('/a(b).svg')"></div> <!-- <a href="/in-a-comment"> -->
<script>const text = '<a href="/in-a-script">';</script>`;

const Home = () => (
  <>
    <div dangerouslySetInnerHTML={{ __html: homeBody }} />
    <img id="odd" src={oddUrl} srcSet={`${oddUrl} 2x`} alt="" />
    <img src={odd} alt="" />
    <img src={dot} alt="" />
    <img src={dotInline} alt="" />
    <pre>{note + empty}</pre>
    <a href={clip}>clip</a>
    <Island
      startedBy={islandStarter}
      on={pageScriptStart}
      runInBrowser={play}
      props={{ path: '/nowhere', files: ['/src/play.ts'], clip }}
    />
    <PageScript src={islandStarter} />
  </>
);

export default {
  siteUrls: ['https://kopi.example', 'https://test.kopi.example/', 'https://kopi.example/next'],
  externalUrls,
  pages: [
    { route: '/', src: import.meta, metadata: { head: homeHead }, body: Home },
    { route: '/guide', src: guideSrc, metadata: {}, body: guideBody },
    { route: '/guide/part', src: partSrc, metadata: {}, body: partBody },
    { route: '/café', src: cafeSrc, metadata: {}, body: cafeBody },
  ],
  layout,
  stylesheets: [siteCss],
  notFound: {
    src: import.meta,
    metadata: {},
    body: () => (
      <>
        <h1 id="nf">addresses not found</h1>
        <a href="#nf">here</a> <a href=" / ">home</a> <a href="https://kopi.example/guide">guide</a>
      </>
    ),
  },
} satisfies Sitemap<Metadata>;
