# What is Hardkopy?

The TypeScript ecosystem already has nearly everything you need to make a static
website. Hardkopy is just the glue code that you'd otherwise write yourself.
There isn't much to it beyond that, it's not some big library or framework. You
write your pages in TypeScript, run a script, and get a folder of HTML files.

Hardkopy is for programmers who know TypeScript and like it. People who like
static type safety, and like having the build tell them what's wrong. Hardkopy
extends that build safety to the links and images in your website: if you delete
a page that another page links to, or import an image that doesn't exist, the build
stops and tells you. Hardkopy is meant for simple sites, like landing pages, help
pages and blogs.

Here's a simple, contrived example of a pricing page,
`src/page/pricing/index.tsx`. It exports three constants, which another file in
our example, `src/sitemap.tsx`, uses to define the site:

```tsx
// import.meta is standard JavaScript: an object that says which file this is.
// Hardkopy uses it to find this page's URL when another page links here.
export const pricingFile = import.meta;

export const pricingMetadata = { title: 'Pricing' };

export const pricingBody = () => <h1>It costs $5</h1>;
```

The `<h1>` is TSX, a syntax for writing HTML in TypeScript. `tsc` understands
TSX in any file that ends in `.tsx`, and checks it like the rest of your code.
Hardkopy only uses React to turn that TSX into HTML when you build. The parts of
React that work in the browser, like hooks, state, effects and reconciliation,
don't come into it.

Now we can make a home page, `src/page/index.tsx`, that links to the pricing
page. You don't have to type `/pricing` by hand, as a string that `tsc` can't
check. You link to `pricingFile`, the constant that the pricing page exports.
Your editor can auto-complete the name, and write the import for you:

```tsx
import { routeTo } from 'hardkopy/build-library/route';
import { pricingFile } from './pricing/index.tsx';

export const homeFile = import.meta;

export const homeMetadata = { title: 'Acme' };

export const homeBody = () => (
  <p>
    See <a href={routeTo(pricingFile)}>what it costs</a>.
  </p>
);
```

Because the link is an import, a good IDE updates it for you when you rename or
move the pricing page, and nothing breaks. If you delete the page, or a link
gets missed, that link becomes an error. The IDE shows you straight away, before
you've run anything. That's handy, but you can't open every file in the project
to see if it's gone red. `tsc` checks all of them, and the build stops if one of
those links is broken.

This helps an LLM in the same way that it helps you. If an LLM writes your code,
it will make mistakes, guaranteed, and you may not have an IDE open to notice
them. But it can run `tsc` and the build itself. They tell it straight away
which link is broken and where, so it can fix that and try again.

Your editor can jump from a link to the page, too. And if you type `/pricng` by
hand after all, the build stops and asks if you meant `/pricing`.

To build the site, you run a short script of your own, `script/build.ts`, with
node or from an npm script:

```ts
import { resolve } from 'node:path';
import { build } from 'hardkopy/tooling/build';

await build({
  root: resolve(import.meta.dirname, '..'),
  sitemap: 'src/sitemap.tsx',
});
```

It points at one file, `src/sitemap.tsx`, and that's where everything comes
together. It's the root of the site: a typed definition, in plain TypeScript,
that `tsc` checks like the rest of your code. It says outright which pages there
are, what URL each one has, and what HTML goes around them. Putting a file in a
certain folder, or giving it a certain name, doesn't make it a page. It's a page
because you list it here. The build renders each page in the list, and turns
each `routeTo` into the URL that you gave the page here.

Websites have had site maps since the early days of the web: a list of what's on
the site. `sitemap.xml` is the one that search engines read. `src/sitemap.tsx` is
the same idea in TypeScript, but the site is built from the list. Hardkopy can
write the `sitemap.xml` from it too.

```tsx
import type { Sitemap } from 'hardkopy/declaration/sitemap';
import { homeBody, homeFile, homeMetadata } from './page/index.tsx';
import { pricingBody, pricingFile, pricingMetadata } from './page/pricing/index.tsx';

export default {
  pages: [
    { route: '/', src: homeFile, metadata: homeMetadata, body: homeBody },
    { route: '/pricing', src: pricingFile, metadata: pricingMetadata, body: pricingBody },
  ],
  // the HTML that goes around every page
  layout: (body, { title }) => (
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

The `satisfies` at the end is what makes the definition type-safe. For example,
if you forget a page's title, that's a type error. And if you'd rather have the
pricing page at `/what-it-costs`, you change it here, and the link on the home
page changes too.

There's a shorthand for the list. If a page calls its exports `src`, `metadata`
and `body`, you can import it with `import * as pricing`, and its line in the
list is `{ route: '/pricing', ...pricing }`. The hello-world example does that.

Run the build script, and your website is in `out/site/`. The home page is
`index.html`, the pricing page is `pricing.html`, and the images and stylesheets
that you import are in `assets/`.

There's no JavaScript in these pages, because you didn't put any there. If a page
needs some, you can give it a bit of simple vanilla JavaScript, or opt in to an
entire framework. Each page loads only what you gave it, so you can have React on
one page, Vue on another, and nothing at all on the rest.
[JavaScript in the browser](./javascript.md) shows how.

The build runs `tsc` first, so it also stops at a type error, such as a missing
title.

You could do that much yourself, with React's `renderToStaticMarkup` and a loop.
That's what Hardkopy does, too. What takes longer is everything you'd want after
that. Hardkopy already has:

- Pages written in markdown, with the links in them checked as well.
- Bundling, for stylesheets, images and fonts as well as JavaScript. Each page
  loads only the ones that you gave it.
- A dev server that refreshes the page when you save.
- A `sitemap.xml`, an Atom feed, redirects and a 404 page.

You add these as you need them.

## Deploying your site

The files in `out/site/` are plain files, and they aren't made for any particular
host. Deploying them is up to you.

The main thing to get right is that the host sends `pricing.html` when somebody
asks for `/pricing`. GitHub Pages already does that. With S3 and CloudFront, your
deploy script can do it, by storing the file under the name `pricing`.

[Output format](../design/output-format/output-format.md)
describes the files, and
[Website lifecycle](../design/website-lifecycle/website-lifecycle.md)
covers what a host has to do with them.

## Tip: put your checks in the build

The build script is yours, so you can add any check you can think of: lint rules,
spelling, problems in the HTML. If one fails, the build stops.

That's the only way to guarantee anything, whoever makes the changes. You could
have a QA team check every change, or an LLM, but both cost time and money.
Sooner or later they'll both get lazy or drop the ball, especially once the site
has more than a dozen or so pages.

Hardkopy only checks that your site fits together, such as its links and images. It
doesn't check that your HTML is valid. For that, run a tool like
[html-validate](https://html-validate.org) on `out/site/` after the build. This site
does: it's the `validate` script in its
[package.json](https://github.com/shorn/hardkopy/blob/main/website/doc/package.json).

[How to influence your coworker's agents](https://sitong.dev/writing/how-to-influence-your-coworkers-agents/)
makes the same case, for teams where everybody's LLMs work on the same code.

## When to use something else

- You already know a web framework, such as Astro or Next.js, and you're happy with
  it. Stick with that. If you wonder why Hardkopy exists as well, read
  [Why I wrote Hardkopy](./why.md).
- The text is written by people who don't program. Use a CMS. With Hardkopy,
  they'd be editing files in your git repo.
- You want hundreds of pages from one template, such as one for each product. Use
  something that makes the pages from a database, such as an e-commerce platform,
  or whatever plugs into your ERP system.
- You're writing a big manual, or a reference site. Use something that's made for
  those, such as Docusaurus or Starlight. Hardkopy has no search yet, and its
  markdown is basic, without tables for example.
- You want something ready-made. Hardkopy has no themes, so you write all the HTML
  and CSS yourself.
- You need releases or support. Hardkopy is new, and its one author wrote it to
  scratch their own itch. Nobody else is known to use it yet. There are no
  releases: npm installs it straight from GitHub, and your lock file keeps you
  on the same commit until you update. The license is MIT, and there's no
  promise of support.
- Something on the list of [limitations](./limitations.md) is a problem for you.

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
`src/sitemap.tsx`. When you want a site of your own, copy that folder and start
from there.
