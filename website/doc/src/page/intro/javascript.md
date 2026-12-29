# JavaScript in the browser

Hardkopy runs your code when you build the site, and writes HTML files. Your code
isn't sent to the people who visit the site, so a page has no JavaScript unless you
add some. This page shows how.

That also goes for React. A component on a page is turned into HTML by the build, and
that's the end of it. If it has an `onClick`, nothing happens when somebody clicks, and
the build doesn't warn you. The part about React, further down, shows how to make it
work.

## A copy button

Say you have a page with a command on it, and a button that copies it. The code for
the button goes in a file of its own, `src/page/install/copy-on-click.ts`:

```ts
import { browserFunction } from 'hardkopy/browser/browser-function';

export const copyOnClick = browserFunction(import.meta, (island) => {
  const command = island.querySelector('code');
  const button = island.querySelector('button');
  button?.addEventListener('click', async () => {
    await navigator.clipboard.writeText(command?.innerText ?? '');
    button.textContent = 'Copied';
  });
});
```

The page, `src/page/install/index.tsx`, says where to use it:

```tsx
import { islandStarter, pageScriptStart } from 'hardkopy/browser/island-starter';
import { Island } from 'hardkopy/build-library/island';
import { PageScript } from 'hardkopy/build-library/page-script';
import { copyOnClick } from './copy-on-click.ts';

export const src = import.meta;
export const metadata = { title: 'Install' };

export const body = () => (
  <>
    <h1>Install</h1>
    <Island startedBy={islandStarter} on={pageScriptStart} runInBrowser={copyOnClick}>
      <code>npm install acme</code>
      <button type="button">Copy</button>
    </Island>
    <PageScript src={islandStarter} />
  </>
);
```

An *island* is a part of a page that your JavaScript works on. What you put inside
`<Island>` is ordinary HTML. It's in the page from the start, so people see the command
and the button before any JavaScript has run.

- `runInBrowser` is the function to run. It's given the island's element, and it can do
  whatever it likes with it.
- `browserFunction` marks a function as one that runs in the browser. `import.meta` tells
  Hardkopy which file it's in, so that Hardkopy knows what to send. You have to export the
  function, because the browser looks it up by its name.
- `islandStarter` is a small script that comes with Hardkopy. It downloads your file
  when it's needed, and calls your function.
- `<PageScript>` puts that script on the page. A page needs it once, however many islands
  it has. If you forget it, the build stops and tells you.

## When it runs

`on` says when your function runs. Its file isn't downloaded before that. You import the
event along with `islandStarter`:

- `pageScriptStart` is as soon as the browser has read the page.
- `visible` is when the island first comes onto the screen. If nobody scrolls that far,
  nothing is downloaded.

## Using a library, and giving it data

Install the library with npm, and import it in the file with your function. This one draws
a chart with [Chart.js](https://www.chartjs.org):

```ts
import Chart from 'chart.js/auto';
import { browserFunction } from 'hardkopy/browser/browser-function';

interface Sales {
  months: string[];
  totals: number[];
}

export const drawSales = browserFunction<Sales>(import.meta, (island, { months, totals }) => {
  const canvas = document.createElement('canvas');
  island.replaceChildren(canvas);
  new Chart(canvas, {
    type: 'bar',
    data: { labels: months, datasets: [{ label: 'Sales', data: totals }] },
  });
});
```

The page passes the data in `props`:

```tsx
<Island
  startedBy={islandStarter}
  on={visible}
  runInBrowser={drawSales}
  props={{ months: ['Jan', 'Feb', 'Mar'], totals: [12, 19, 8] }}
>
  <p>We sold 12 in January, 19 in February and 8 in March.</p>
</Island>
```

- Your function decides what happens to the HTML in the island. This one replaces the
  sentence with the chart. If you put nothing inside the island, that part of the page
  stays blank until your JavaScript fills it in.
- TypeScript checks the props. If you leave out `totals`, your editor shows an error on the
  page.
- The props are written into the page as JSON, and read from there in the browser. So your
  function can only ask for what JSON can hold: text, numbers, `true` and `false`, lists and
  plain objects. If it asks for a `Date`, your editor shows an error.
- Anybody can read the props in the page's source.
- Only pages with this island download Chart.js.

Some libraries use `window` as soon as they're imported. The build loads your file too, to
find the function in it, and there's no `window` there. It stops with "window is not
defined". Import a library like that inside the function. This is
[Leaflet](https://leafletjs.com), which draws maps:

```ts
import { browserFunction } from 'hardkopy/browser/browser-function';
import 'leaflet/dist/leaflet.css';

export const drawMap = browserFunction(import.meta, async (island) => {
  const { map } = await import('leaflet');
  island.style.height = '300px';
  map(island).setView([1.35, 103.8], 11);
});
```

A stylesheet that you import like this is downloaded along with the function's file.
TypeScript doesn't know about stylesheets in npm packages. To get rid of its error, add a
file such as `src/leaflet.d.ts`, with this line in it:

```ts
declare module 'leaflet/dist/leaflet.css';
```

### Dates, and other data that JSON can't hold

Send it as text. If you only have a date or two, you can write the text yourself, such as
`day: '2026-12-29'`.

For more than that, a library can turn your data into text and back.
[devalue](https://github.com/sveltejs/devalue) is a small one that knows dates, maps, sets and a
few others. Keep both directions in one file, `src/page/sales/sales-text.ts`:

```ts
import { parse, stringify } from 'devalue';

export interface Sale {
  at: Date;
  total: number;
}

export const salesToText = (sales: Sale[]): string => stringify(sales);
export const textToSales = (text: string): Sale[] => parse(text) as Sale[];
```

The page sends the text:

```tsx
<Island
  startedBy={islandStarter}
  on={visible}
  runInBrowser={showLastSale}
  props={{ sales: salesToText(sales) }}
/>
```

And your function turns it back into data:

```ts
import { browserFunction } from 'hardkopy/browser/browser-function';
import { textToSales } from './sales-text.ts';

export const showLastSale = browserFunction<{ sales: string }>(import.meta, (island, props) => {
  const last = textToSales(props.sales).at(-1);
  if (last) island.textContent = `Last sale: ${last.at.toLocaleString()}`;
});
```

A `Date` is a moment, and not a day. A reader in another time zone can see another day than you
do. If you mean a day, send it as text.

## React

This component works out a price as you type. It's `src/page/pricing/SeatPrice.tsx`, and
there's nothing about Hardkopy in it:

```tsx
import { useState } from 'react';

export function SeatPrice({ perSeat }: { perSeat: number }) {
  const [seats, setSeats] = useState(5);
  return (
    <label>
      <input type="number" value={seats} onChange={(e) => setSeats(Number(e.target.value))} />{' '}
      seats cost ${seats * perSeat} a month
    </label>
  );
}
```

A second file, `hydrate-seat-price.ts`, says that it runs in the browser:

```ts
import { browserFunction } from 'hardkopy/browser/browser-function';
import { hydrateWithReact } from 'hardkopy/browser/react';
import { SeatPrice } from './SeatPrice.tsx';

export const hydrateSeatPrice = browserFunction(import.meta, hydrateWithReact(SeatPrice));
```

And this goes in the page, along with the `<PageScript>`:

```tsx
import { FunctionRenderedIsland } from 'hardkopy/build-library/function-rendered-island';
import { renderWithReact } from 'hardkopy/build-library/render-with-react';

<FunctionRenderedIsland
  startedBy={islandStarter}
  on={visible}
  props={{ perSeat: 4 }}
  renderInBuild={renderWithReact(SeatPrice)}
  runInBrowser={hydrateSeatPrice}
/>
```

It's another kind of island, because you don't write what's in it. A function makes the HTML:

- `renderInBuild` runs when you build the site. Here it makes the component's HTML, so the price
  for 5 seats is in the page from the start.
- `runInBrowser` runs in the reader's browser. Here React takes over that HTML, which is called
  *hydrating* it, and from then on the price changes as you type.

Both get the same `props`.

You can also have React start from nothing, with `replaceWithReact` in place of
`hydrateWithReact`, and an ordinary `<Island>`. React then removes whatever is in the island, and
renders the component there. You can put any HTML in the island, or none. Use it for a component that can't run in the
build, for example because it uses `window` while it renders.

Only pages with a React island download React. The copy button and Hardkopy's starter are
about 2 KB together, and React is about 190 KB, both before compression.

## Other frameworks

The function that you give to `browserFunction` can start any framework. This is
[Preact](https://preactjs.com), in an island with nothing inside it:

```ts
import { h, render } from 'preact';
import { browserFunction } from 'hardkopy/browser/browser-function';
import { Poll } from './Poll.tsx';

export const showPoll = browserFunction<{ question: string }>(import.meta, (island, props) => {
  render(h(Poll, props), island);
});
```

- A framework with files of its own kind, such as `.vue` or `.svelte`, also needs its Vite plugin
  in your `vite.config.ts`.
- If you want the framework to hydrate HTML, use a `<FunctionRenderedIsland>`, and make the HTML
  with the framework's own function for it. For Preact that's `render` from
  `preact-render-to-string`: `renderInBuild={(props) => render(h(Poll, props))}`.

Each page only downloads what its own islands use. So you can have React on one page and Vue
on another.

## Loading data when the page is open

Your function can be `async`, and can `fetch` whatever it needs. This one shows how many are left
in stock:

```ts
import { browserFunction } from 'hardkopy/browser/browser-function';

export const showStock = browserFunction(import.meta, async (island) => {
  const response = await fetch('https://api.acme.example/stock');
  const { left } = (await response.json()) as { left: number };
  island.textContent = `${left} left`;
});
```

## Linking to a page, or using a file

The address of a page is worked out when you build the site. So look it up on the page that has the
island, and pass it to your function like any other prop:

```tsx
import { routeTo } from 'hardkopy/build-library/route';
import { src as pricing } from '#src/page/pricing/index.tsx';

<Island
  startedBy={islandStarter}
  on={visible}
  runInBrowser={linkToPrices}
  props={{ pricingPage: routeTo(pricing) }}
/>
```

```ts
export const linkToPrices = browserFunction<{ pricingPage: string }>(import.meta, (island, props) => {
  const link = document.createElement('a');
  link.href = props.pricingPage;
  link.textContent = 'See the prices';
  island.replaceChildren(link);
});
```

Your browser code can't import a page itself. The page would go to the reader with everything that
it uses, so the build stops.

A file from your `public/` folder is different. Your browser code can import that, and gets its
address. For example, to load `public/stock.json`:

```ts
import stock from '#public/stock.json';

const response = await fetch(stock);
```

- For that, `#public/` has to be in your `package.json`.
  [Site anatomy](../design/site-anatomy/site-anatomy.md) shows the lines.
- You can type an address by hand as well, but nobody checks it. On a page the build does, and
  in your browser code it can't.

## Somebody else's script

For analytics, a chat window or anything else that comes as a `<script>` tag, you don't need any
of this. Put the tag on the page, or in the layout if every page should have it:

```tsx
<script defer src="https://stats.example.com/count.js" data-site="acme" />
```

## Which code runs where

- The file with your function goes to the browser, along with everything that it imports. So don't
  keep a password there.
- That's also why the function can't be in the page's own file, and a React component for an
  island can't either. The build stops if one is.
- Code for the browser can't use node, such as `node:fs`. The build stops, and names the file and
  the import.
- The build loads the file as well, but it doesn't run your function. So `document` is fine inside
  the function, and stops the build outside it.
- A page and your browser code can import the same file, for example one that formats a price.
  That works if the code in it works in both places. If it uses `process`, which only node
  has, the build doesn't notice, and it breaks in the browser. If you have a lot of shared
  code, you can have TypeScript check for that:
  [Site anatomy](../design/site-anatomy/site-anatomy.md) says how.

## When something's wrong

Your editor shows an event that doesn't exist, and props that are missing or wrong. The build stops for those
too, and for the other mistakes on this page that it can see.

What it can't see is what your function does. Hardkopy doesn't handle errors for you, so whatever a
reader should see after one is up to your own code. The rest of the page still works, and so do
the other islands. The browser's console says which one it was:

```
[hardkopy] The island showStock didn't start, because its function threw an error: …
```

- **If your function throws an error**, the island's HTML stays as it was at that moment.
- **If a click handler throws one**, it shows up in the console like any other error, without the
  name of the island.
- **If a React component throws one while it renders**, React removes everything in that island. The
  console names the island, and in dev also the component. To show something else in its place, put an
  [error boundary](https://react.dev/reference/react/Component#catching-rendering-errors-with-an-error-boundary)
  in your component.

## More

- [Progressive enhancement](../example/enhancement/index.tsx) and
  [React hydration](../example/hydration/index.tsx) are two pages of this site with an island on
  them. Their code is
  [on GitHub](https://github.com/shorn/hardkopy/tree/main/website/doc/src/page/example).
- You can start an island at an event of your own, such as a click.
  [Model](../design/model/model.md) shows how.
