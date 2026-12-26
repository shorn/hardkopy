# Images and other files

## An image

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

This works for `.png`, `.jpg`, `.jpeg`, `.gif`, `.svg`, `.webp` and `.avif`.

## A favicon, and other files that keep their name

Put them in a folder named `public`, next to `package.json`. Everything in there
is copied to your site under its own name. So `public/favicon.svg` is at
`/favicon.svg`. To use it, add this to the `<head>` in `src/shell.tsx`:

```tsx
<link rel="icon" href="/favicon.svg" />
```

`public` is also the place for videos, for files that people download, and for a
file that some other service asks you to put on your site.

The build checks that a link to one of these files is right. It doesn't check
the URL in an `<img>` or a `<video>`, so have a look at the page.

If your site is going to be in a folder, such as
`https://acme.github.io/my-site`, these URLs have to start with that folder.
[Publishing](./publish.md) has more about that.
