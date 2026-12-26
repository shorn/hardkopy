# The HTML around every page

That's your shell, `src/shell.tsx`. Hardkopy calls it for every page, and it
returns the whole document. So what you add there is on every page.

## A menu

Here's a `src/shell.tsx` with a menu that shows which page you're on. The new
parts are the imports of `routeTo` and the pages, `menu`, `Menu`, and the line
with `<Menu` in the body. Put your own pages in the imports and in `menu`:

```tsx
import { routeTo } from 'hardkopy/build-library/route';
import type { Shell } from 'hardkopy/declaration/sitemap';
import * as home from './page/index.tsx';
import * as pricing from './page/pricing/index.tsx';
import * as help from './page/help/index.tsx';

/** What every page says about itself. */
export interface Metadata {
  title: string;
}

const menu = [
  { page: home, text: 'Home' },
  { page: pricing, text: 'Pricing' },
  { page: help, text: 'Help' },
];

const Menu = ({ current }: { current: Metadata }) => (
  <nav>
    {menu.map(({ page, text }) => (
      <a
        key={text}
        href={routeTo(page.src)}
        aria-current={page.metadata === current ? 'page' : undefined}
      >
        {text}
      </a>
    ))}
  </nav>
);

export const shell: Shell<Metadata> = (body, metadata, assets) => (
  <html lang="en">
    <head>
      <meta charSet="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <title>{metadata.title}</title>
      {assets.stylesheets.map((href) => (
        <link key={href} rel="stylesheet" href={href} />
      ))}
    </head>
    <body>
      <Menu current={metadata} />
      {body}
      {assets.scripts.map((src) => (
        <script key={src} type="module" src={src} />
      ))}
    </body>
  </html>
);
```

The shell isn't told which page it's for. But the `metadata` that it gets is the
very object that the page exports. So `page.metadata === current` is only true
for the page that you're on.

The menu has to be a component, because `routeTo` only works in a component. [In
the `shell` function itself, you'd get an error](./link.md).

The link to the current page has the attribute `aria-current`, so you can give
it a style of its own in `src/global.css`:

```css
nav a {
  margin-right: 1rem;
}

nav a[aria-current] {
  font-weight: bold;
}
```

If you want the menu to open and close on a phone, `<details>` can do that
without any code. To do it with code, see [Something
interactive](./interactive.md).

## When some pages should look different

You have one shell for all your pages, but it can look at the metadata. If your
landing page shouldn't have the menu, add `hideMenu?: boolean` to `Metadata`,
and write this in the shell in place of `<Menu current={metadata} />`:

```tsx
{!metadata.hideMenu && <Menu current={metadata} />}
```

Then put `hideMenu: true` in the metadata of that page.

## The picture that people see when they share a page

Chat programs and social networks get it from the `<head>` of the page. They
need its full address, with `https://` in front. So first add the address of
your site to `script/site.ts`, as `canonicalBase`. ([Publishing](./publish.md)
shows how.)

Put the picture in `src/cover.png`, and add these to the imports in the shell:

```tsx
import { url as cover } from './cover.png';
import { site } from '../script/site.ts';
```

And these to the `<head>`:

```tsx
<meta property="og:title" content={metadata.title} />
<meta property="og:image" content={new URL(cover, site.canonicalBase).href} />
```

It has to be `{ url as cover }`. If you write `import cover from './cover.png'`,
and the picture is smaller than 4 KB, `cover` isn't an address. It's the whole
picture, written out as text, and nobody would see it.
