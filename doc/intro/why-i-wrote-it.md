# Why I wrote Hardkopy

I'm Shorn. I made Hardkopy so that I could write a website the way I'd write any
other program, in TypeScript. The pages are TSX, or markdown when they're mostly
text. You run a script, and get a folder of HTML files, with no JavaScript in
them unless you put some there. That folder is all I'm after. Where it goes is
up to me. ([Here's what the code looks like](./what-is-hardkopy.md).)

I needed it for [kopi.cloud](https://kopi.cloud), the website of my email
forwarding service. That's some landing pages, some help pages and a blog. The
old version was built with Next.js. Every new version of Next.js changes a lot,
and keeping up is too much work for a site like that, because at the end of it
you have the same landing page.

Astro is made for exactly this kind of site, and it's a good choice for a lot of
people. I built kopi.cloud in it as well, to compare it with Hardkopy, and there
were two things I didn't want.

One is that you write your pages in Astro's own language. Your editor needs a
plugin to understand it, and tsc can't read it. Astro has a checker of its own,
but that misses some things that tsc would find, such as a misspelt tag
(`<dvi>`).

The other is how much depends on what a file is called, and where you put it. If
you rename `pricing.astro` to `_pricing.astro`, that page is gone from your
site. I'd rather write down what's on the site. In Hardkopy, that's a list, and
the pages in it are ordinary imports:

```tsx
import * as home from './page/index.tsx';
import * as pricing from './page/pricing/index.tsx';

export default {
  pages: [
    { route: '/', ...home },
    { route: '/pricing', ...pricing },
  ],
  // and the HTML that goes around every page
};
```

I can follow those in my editor, and if I delete the pricing page, tsc shows me
every file that still imports it.

A link to a page is made from the same import:

```tsx
<a href={routeTo(pricing.src)}>what it costs</a>
```

(Every page exports a `src`, which says what file it's in.)

If you type a link by hand, such as `<a href="/pricing">`, the build checks that
there's a page there. It doesn't check relative ones yet, such as `./pricing`,
or links that a script adds to the page in the browser.

I used to think that TSX was one more special language, and dismissed React
because of it. Then I went looking for a way to do in TypeScript what ScalaTags
does in Scala, where HTML is typed function calls. TSX turned out to be just that.

I didn't want to invent anything that's already there. So tsc, Vite and React do
the work, and Hardkopy is the 2,500 lines or so that join them up. There's no
`hardkopy` command, only functions like `build()`, which you call from a script
of your own.

To be fair to Next.js and Astro, Hardkopy has some of the same problems:

- The folders `src`, `out` and `public` have to be called that. If you'd rather
  not write a URL for every page, Hardkopy can use the names of the folders
  instead, and then names matter here too.
- The build doesn't look for type errors, and neither does Astro's. You have to
  run tsc yourself.
- It's built on Vite, React and Node.js, and they keep changing too.

Hardkopy comes from GitHub and not from npm, on purpose. If there's something in
it that you don't like, you can fork it, fix it, and point your `package.json`
at your fork, without publishing anything. And with LLMs, fixing it yourself is
a lot more realistic than it used to be.

Hardkopy is for small sites, medium-sized at most, and for programmers who have
one to put up and don't feel like learning a framework for it. I made it for my
own site. You can use it for yours too, under the MIT license, though there's no
promise of support. [Here's how to set one up](../use/set-up.md).
