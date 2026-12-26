# Pages

To add a page, make a folder with an `index.tsx` in it. This one is
`src/page/pricing/index.tsx`:

```tsx
export const src = import.meta;

export const metadata = { title: 'Pricing' };

export const body = () => <h1>It costs $5</h1>;
```

`src` is the same line in every page. It says which file the page is in, and
that's how other pages [link to it](./link.md). `metadata` is what the page
tells the shell about itself. `body` is a function that returns what's on the
page. The text can also be in [a markdown file](./markdown.md) beside this one.
Then the last line is `export { default as body } from './pricing.md';`.

After that, add the page to the list in `src/sitemap.tsx`:

```tsx
import * as pricing from './page/pricing/index.tsx';

export default {
  pages: [
    { route: '/', ...home },
    { route: '/help', ...help },
    { route: '/pricing', ...pricing },
  ],
```

A page that isn't in the list isn't on your site, and neither the build nor tsc
says so.

If you haven't used React before: it's `className`, and not `class`. And if you
start a new line in your code before or after a tag, there's no space at that
point on the finished page. Write `{' '}` if you need one.

## The URL

The URL is the `route` in the list. It starts with a `/`, and doesn't end with a
`/` or with `.html`. It doesn't have to be the name of the folder.

If most of your URLs are the same as the names of your folders, you don't have
to type them. Tell the sitemap where the pages are, with `pageRoot`:

```tsx
export default {
  pageRoot: new URL('./page/', import.meta.url).href,
  pages: [home, help, pricing, { route: '/terms', ...legal }],
```

A page without a `route` now gets its URL from its folder. So
`src/page/help/email/index.tsx` is at `/help/email`, even if there's no page at
`/help`. The page in the folder `legal` needs a `route` here, because it's at
`/terms`.

Name your folders with plain letters, digits, dashes, underscores and dots. If
there's a space or an accent in the name, markdown links to that page come out
broken, and nothing tells you.

## Change a URL, or take a page away

To change a URL, change the `route` in the list, for example to
`{ route: '/what-it-costs', ...pricing }`. The folder can keep its name. [Links
that you made with `routeTo`](./link.md) change with it, and so do links in
markdown that go to the page's file. If you typed the old URL somewhere, the
build stops and tells you where.

But other websites may still link to the old URL. To send those visitors to the
new one, add a redirect next to `pages`:

```tsx
  redirects: [{ from: '/pricing', to: '/what-it-costs' }],
```

This puts a small page at the old URL, which sends the browser to the new one.
It isn't a real redirect (a 301), because only a web server can do that. If you
can set one up on your server, do that instead.

To take a page away, delete its folder. `npm run check` then shows you which
files still import the page, and the build stops at links to it in markdown.

## Titles and descriptions

You decide what's in `metadata`. Hardkopy only passes it on to your shell. So if
you want a description for every page, add one to the type in `src/shell.tsx`:

```tsx
export interface Metadata {
  title: string;
  /** What a search engine shows under the title. */
  description: string;
}
```

And put this in the `<head>`, further down in the same file:

```tsx
<meta name="description" content={metadata.description} />
```

Now `npm run check` complains about every page that doesn't have one.

You can also make it optional, as in `description?: string`. But then nothing
tells you if you've misspelt it in a page, unless you give that page's metadata
a type:

```tsx
import type { Metadata } from '../../shell.tsx';

export const metadata: Metadata = { title: 'Pricing', description: 'What Acme costs.' };
```

If you want the name of your site in every title, write it in the shell like
this:

```tsx
<title>{`${metadata.title} - Acme`}</title>
```

`<title>{metadata.title} - Acme</title>` looks right too, but then every page
has an empty title. React wants one single string there. `npm run dev` prints a
warning about it, and the build doesn't.

## Files and data

A page is ordinary TypeScript that runs in node when you build your site. So it
can read a file, or fetch something. `body` can't be async, so do your waiting
at the top of the file. This page shows the version number from a file
`release.json`, which is next to `package.json` and has `{ "version": "1.4.0" }`
in it:

```tsx
import { readFile } from 'node:fs/promises';

const { version } = JSON.parse(await readFile('release.json', 'utf8')) as { version: string };

export const src = import.meta;

export const metadata = { title: 'Download' };

export const body = () => <p>The current version is {version}.</p>;
```

## The not-found page

This is what people see at a URL that doesn't exist. Write it as a component,
such as `src/not-found.tsx`:

```tsx
import { routeTo } from 'hardkopy/build-library/route';
import { src as home } from './page/index.tsx';

export const NotFound = () => (
  <>
    <h1>There's nothing here</h1>
    <p>
      Try the <a href={routeTo(home)}>home page</a>.
    </p>
  </>
);
```

It doesn't go in the list, because it has no URL. It has a place of its own in
`src/sitemap.tsx`, and that's where its metadata goes too:

```tsx
import { NotFound } from './not-found.tsx';

export default {
  notFound: { metadata: { title: 'Not found' }, body: NotFound },
```

(If you've made the description required, add one here too.)

It gets your shell, like any other page. The build writes it to `404.html`,
which is where most hosts look for it. To see it while you work, go to a URL
that you've made up.

## If your old URLs end in a slash

Many other tools make URLs such as `/pricing/`. In Hardkopy that page is at
`/pricing`, and on some hosts, such as GitHub Pages, people with an old link end
up at your not-found page. `redirects` can't help there, because `from` can't
end in a slash. But your not-found page can send them to the right place. Put
this in it, below the text:

```tsx
<script
  dangerouslySetInnerHTML={{
    __html: `
      if (location.pathname.endsWith('/')) {
        const url = location.pathname.replace(/[/]+/g, '/').slice(0, -1);
        fetch(url, { method: 'HEAD' }).then((answer) => {
          if (answer.ok) location.replace(url + location.search + location.hash);
        });
      }`,
  }}
/>
```

It first asks if there's a page at the other URL. If there's only a folder with
that name, GitHub Pages puts the slash back, and without the question that would
go on forever.
