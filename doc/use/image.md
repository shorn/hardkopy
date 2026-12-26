# Images and other files

## A photo or a screenshot

Put it in the folder of the page that it's on. In markdown, that's all it takes:

```md
![The team in the office](./team.jpg)
```

In a page that's written in TSX, import it:

```tsx
import team from './team.jpg';

export const src = import.meta;

export const metadata = { title: 'About us' };

export const body = () => (
  <img src={team} alt="The team in the office" width={800} height={600} />
);
```

(You can leave out `width` and `height`. With them, the page doesn't jump when
the image arrives. In markdown, you can't give an image a size.)

The build copies the image to your site as it is. So if it's a 5 MB photo, make
it smaller first. The copy gets a new name whenever you change the image, so
nobody sees an old one.

This works for `.png`, `.jpg` and `.gif`, in small letters. If you have a
`.jpeg` or a `.JPG`, rename it.

## A logo in SVG, or any other kind of image

Put it in a folder named `public`, next to `package.json`, and type its URL in a
TSX page, or in [your shell](./shell.md):

```tsx
<img src="/logo.svg" alt="Acme" />
```

Don't import an SVG or a WebP. It looks fine in `npm run dev`, but on your
published site it's a broken image. (An SVG of less than 4 KB does work, until
somebody makes it bigger.) Your editor and `npm run check` complain about the
import, and they're right. (If you add `vite/client` to `tsconfig.json`, as
Vite's docs suggest, they stop complaining, and the image is still broken.)

None of that works in markdown, which only takes a `.png`, `.jpg` or `.gif`. So
put the `<img>` in the page's `index.tsx`, between two pieces of markdown. It's
the same as with a table, and [Markdown](./markdown.md) shows how to do that.

The build doesn't check that there's a file at the URL in an `<img>`, so have a
look at the page.

## A favicon, and other files that keep their name

Everything in `public` is copied to your site under its own name. So
`public/favicon.svg` is at `/favicon.svg`. To use it, add this to the `<head>`
in `src/shell.tsx`:

```tsx
<link rel="icon" href="/favicon.svg" />
```

`public` is also the place for files that people download, and for a file that
some other service asks you to put on your site. (If that's an `.html` file,
`npm run preview` doesn't find it, but your published site does.)

If your site is going to be in a folder, such as
`https://acme.github.io/my-site`, these URLs have to start with that folder.
[Publishing](./publish.md) has more about that.
