# Hardkopy

Hardkopy is a small TypeScript library for making static websites. You write the
pages in TypeScript, run a build, and get a folder of HTML files, which you can
put on GitHub Pages or a host like it.

It's for when you're the programmer who has to do the website: a landing page,
some help, maybe a blog. You know TypeScript already, and you don't want to
learn a web framework on top of it.

This is a pricing page, `src/page/pricing/index.tsx`:

```tsx
export const src = import.meta;

export const metadata = { title: 'Pricing' };

export const body = () => <h1>It costs $5</h1>;
```

Every page is a folder with a file like that in it. React turns it into HTML
when you build, and that's all React is there for. `src` is there so that other
pages can link to this one. The line is the same in every page, but
`import.meta` has the path of the file in it.

Now the home page needs a link to the pricing page. You don't type `/pricing`.
You import the page, and link to that:

```tsx
import { routeTo } from 'hardkopy/build-library/route';
import { src as pricing } from './pricing/index.tsx';

export const src = import.meta;

export const metadata = { title: 'Acme' };

export const body = () => (
  <p>
    See <a href={routeTo(pricing)}>what it costs</a>.
  </p>
);
```

So if you delete the pricing page, your editor and tsc point at every link like
this one, and the build stops. You find the dead links before your visitors do.
Your editor can jump from a link to the page, too, because it's an import like
any other. And if you type `/pricng` by hand after all, the build stops and asks
if you meant `/pricing`.

`routeTo` gets the URL from `src/sitemap.tsx`, which is your list of pages. (It
isn't the `sitemap.xml` that search engines read.)

```tsx
import type { Sitemap } from 'hardkopy/declaration/sitemap';
import * as home from './page/index.tsx';
import * as pricing from './page/pricing/index.tsx';

export default {
  pages: [
    { route: '/', ...home },
    { route: '/pricing', ...pricing },
  ],
  // the HTML that goes around every page
  shell: (body, { title }) => (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <title>{title}</title>
      </head>
      <body>{body}</body>
    </html>
  ),
} satisfies Sitemap<{ title: string }>; // what every page's metadata needs
```

If you'd rather have the pricing page at `/what-it-costs`, you change it here,
and the link on the home page changes too. And if you forget a page's title,
that's a type error.

Then there's the script that builds it all, `script/build.ts`:

```ts
import { resolve } from 'node:path';
import { build } from 'hardkopy/tooling/build';

await build({
  root: resolve(import.meta.dirname, '..'),
  sitemap: 'src/sitemap.tsx',
});
```

Run that with node, and your HTML files are in `out/site/`. There's no JavaScript
in them, because you didn't put any there. The build doesn't look for type
errors, such as a missing title. You run `tsc` for those, as usual.

You could do that much yourself, with React's `renderToStaticMarkup` and a loop.
That's what Hardkopy does, too. What takes longer is everything you'd want after
that. Hardkopy already has:

- Pages written in markdown, with the links in them checked as well.
- Bundling, for stylesheets, images, fonts and scripts. Each page loads only the
  scripts that you gave it.
- A dev server that refreshes the page when you save.
- A `sitemap.xml`, an Atom feed, redirects, a 404 page and syntax highlighting.

You [switch them on](../use/set-up.md) as you need them. Most take a few lines.
Markdown takes two small files that you copy from the same page.

## When to use something else

- The text is written by people who don't program. There's no admin screen, so
  they'd be editing files in your git repo.
- You want hundreds of pages from one template, such as one for each product.
  Hardkopy isn't made for that. Every page is meant to have a folder and a file
  of its own.
- You're writing a big manual. Hardkopy's markdown is basic: it has no tables,
  and you can't link to a heading. There's no search either.
- You want something ready-made. There are no themes, and you set the project up
  yourself.
- You need releases or support. Hardkopy is new, and it has one author, Shorn,
  who wrote it for their own website, [kopi.cloud](https://kopi.cloud). Nobody
  else is known to use it yet. There are no releases: npm installs it straight
  from GitHub, and your lock file keeps you on the same commit until you update.
  The license is MIT, and there's no promise of support.

## Try it

You need git, and node 26. (Older versions work too, back to 22.18, but npm
prints a warning. If npm stops with the error `EALLOWGIT`, you need a newer
npm.) This takes about half a minute:

```
git clone https://github.com/shorn/hardkopy
cd hardkopy/website/example/hello-world
npm install
npm run build
```

Then open `out/site/index.html` in a browser. All it says is hello world, but
the comments in the code say what each part is for. Start with
`src/sitemap.tsx`. When you want a site of your own,
[set one up](../use/set-up.md).

There are other tools for this, such as Astro. [Here's why Shorn wrote another
one](./why-i-wrote-it.md).
