# Links

## To another page

In a page that's written in TSX, import the `src` of the other page, and give it
to `routeTo`:

```tsx
import { routeTo } from 'hardkopy/build-library/route';
import { src as pricing } from '../pricing/index.tsx';

export const body = () => (
  <p>
    See <a href={routeTo(pricing)}>what it costs</a>.
  </p>
);
```

In markdown, link to the other page's file:

```md
See [what it costs](../pricing/index.tsx).
```

When you build your site, both become the URL of that page. Your editor can
follow these links, and the build stops if the page is gone.

You can also type the URL yourself, `<a href="/pricing">` or
`[what it costs](/pricing)`. The build checks that there's such a page. But if
your site is going to be in a folder, such as `https://acme.github.io/my-site`,
you'd have to type the folder as well. `routeTo`, and markdown links to a page's
file, get that right by themselves.

In TSX, start the URL with a `/`. Nothing checks one that doesn't, such as
`<a href="./pricing">`.

`npm run dev` doesn't notice if you type a URL wrong in TSX. The build does.

For links that are on every page, such as a menu, see [the
shell](./shell.md).

## To a heading

Every heading in markdown has an id. It's made from the text of the heading, as
on GitHub: in small letters, with dashes for the spaces, and without the
punctuation. So `## How refunds work` has the id `how-refunds-work`, and this is
a link to it on the same page:

```md
See [how refunds work](#how-refunds-work).
```

This one is in the markdown of another page:

```md
See [how refunds work](../help/index.tsx#how-refunds-work).
```

And this one is in TSX:

```tsx
import { routeTo } from 'hardkopy/build-library/route';
import { src as help } from '../help/index.tsx';

export const body = () => (
  <a href={`${routeTo(help)}#how-refunds-work`}>How refunds work</a>
);
```

(If a page has the same heading twice, the second one gets `-1` at the end, as
on GitHub. If the heading is in TSX, it only has an id if you give it one, as in
`<h2 id="refunds">`.)

The build stops if there's no such id. So if you change a heading, you find out
which links went to it.

## To a file

Put a PDF, or anything else for people to download, in a folder named `public`,
next to `package.json`. Then `public/brochure.pdf` is at `/brochure.pdf`:

```md
Read [our brochure](/brochure.pdf).
```

The build checks that it's there.

## To another website

Write the link as you would anywhere else. The build doesn't check those.
