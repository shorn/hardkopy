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

Don't type a URL that starts with a dot in TSX, such as `<a href="./pricing">`.
Nothing checks it.

`npm run dev` doesn't notice if you type a URL wrong in TSX. The build does.

## In a menu, and the error about "only while a page renders"

If you call `routeTo` directly in the shell, or at the top of a file, you get
this error:

```
routeTo resolves routes, which exist only while a page renders (prerender)
```

`routeTo` only works while React is making HTML out of a component. A page's
`body` is a component. The shell looks like a component too, but Hardkopy calls
it as an ordinary function, before React starts. So make a component for the
menu, above the shell in `src/shell.tsx`:

```tsx
import { routeTo } from 'hardkopy/build-library/route';
import { src as pricing } from './page/pricing/index.tsx';

const Menu = () => (
  <nav>
    <a href={routeTo(pricing)}>Pricing</a>
  </nav>
);
```

Then put `<Menu />` in the shell, above `{body}`. [There's more about menus
here](./shell.md).

## To a heading

You can only link to something that has an id. In TSX, you can give a heading an
id, but markdown has no way to do that. So a heading that you want to link to
has to be in the page's `index.tsx`, and the markdown before and after it goes
in two files. If your help page has a heading "Refunds", replace `help.md` with
`start.md` and `refunds.md`, and write this in `src/page/help/index.tsx`:

```tsx
import Start from './start.md';
import Refunds from './refunds.md';

export const src = import.meta;

export const metadata = { title: 'Help' };

export const body = () => (
  <>
    <Start />
    <h2 id="refunds">Refunds</h2>
    <Refunds />
  </>
);
```

Now `[refunds](#refunds)` works on the same page, and
`[refunds](../help/index.tsx#refunds)` in the markdown of another page. In TSX,
it's this:

```tsx
import { routeTo } from 'hardkopy/build-library/route';
import { src as help } from '../help/index.tsx';

export const body = () => <a href={`${routeTo(help)}#refunds`}>refunds</a>;
```

The build stops if there's no such id. (And yes, you have to do this for every
heading that you want to link to.)

## To a file

Put a PDF, or anything else for people to download, in a folder named `public`,
next to `package.json`. Then `public/brochure.pdf` is at `/brochure.pdf`:

```md
Read [our brochure](/brochure.pdf).
```

The build checks that it's there.

## To another website

Write the link as you would anywhere else. The build doesn't check those.
