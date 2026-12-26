# Something interactive

A page is only HTML. React makes it when you build your site, and in the browser
there's no React left. So nothing happens when somebody clicks on this:

```tsx
export const body = () => <button onClick={() => alert('Hi')}>Say hi</button>;
```

You don't get an error either, not even in the browser. `useState` and
`useEffect` don't do anything in a page, for the same reason.

If something only has to open and close, `<details>` can do that without any
code. For anything else, you have to say which part of the page needs code, and
give it that code. It can be a small function, or a React component. The
function comes first here, and React after it.

## With a function

This button counts how often you click on it. The page,
`src/page/counter/index.tsx`, puts an `Island` around it, with a name:

```tsx
import { Island } from 'hardkopy/build-library/island';

export const src = import.meta;

export const metadata = { title: 'Counter' };

export const body = () => (
  <Island name="Counter" props={{ start: 5 }}>
    <button type="button">5</button>
  </Island>
);

export { default as pack } from './pack.ts';
```

The last line gives the page a pack of its own. That's a file like
`src/pack.ts`, which every page loads, but this one is only for this page. It's
`src/page/counter/pack.ts`, and it has a function with the same name as the
`Island`:

```ts
import { pack } from 'hardkopy/declaration/pack';

export default pack(import.meta, {
  Counter: (el, props) => {
    const button = el.querySelector('button');
    if (!button) return;
    let { start: count } = props as { start: number };
    button.addEventListener('click', () => {
      count += 1;
      button.textContent = String(count);
    });
  },
});
```

(And the page has to be in the list in `src/sitemap.tsx`, like every page.)

An `Island` becomes a `<div>`. When the page has loaded, Hardkopy calls your
function with that `<div>`, and with the `props` from the page. If there's no
function with that name, the build stops.

The button is part of the HTML, so it's on the screen before the script arrives.
The script is less than 1 kB, and only this page loads it.

The `props` are in the HTML too, as JSON, and anybody can read them there.
TypeScript doesn't check them. If the page has `begin: 5` and the function reads
`start`, there's no error, and the button says `NaN` when you click on it. To
have them checked, export a type from `pack.ts`:

```ts
export interface CounterProps {
  start: number;
}
```

Write `props as CounterProps` in the function, and use the same type in the
page:

```tsx
import type { CounterProps } from './pack.ts';
```

```tsx
<Island name="Counter" props={{ start: 5 } satisfies CounterProps}>
```

## With a React component

You don't have to install anything. Write the component the way you always do,
in a file of its own. This is `src/page/counter/Counter.tsx`:

```tsx
import { useState } from 'react';

export function Counter({ start }: { start: number }) {
  const [count, setCount] = useState(start);
  return (
    <button type="button" onClick={() => setCount(count + 1)}>
      {count}
    </button>
  );
}
```

In the pack, `src/page/counter/pack.ts`, give it a name, and wrap it in
`reactActivate`:

```ts
import { pack } from 'hardkopy/declaration/pack';
import { reactActivate } from 'hardkopy/browser/react';
import { Counter } from './Counter.tsx';

export default pack(import.meta, { Counter: reactActivate(Counter) });
```

And in the page, `src/page/counter/index.tsx`, wrap it in `reactIsland`, with
the same name:

```tsx
import { reactIsland } from 'hardkopy/build-library/island';
import { Counter } from './Counter.tsx';

const CounterIsland = reactIsland('Counter', Counter);

export const src = import.meta;

export const metadata = { title: 'Counter' };

export const body = () => <CounterIsland start={5} />;

export { default as pack } from './pack.ts';
```

This time TypeScript does check the props. But they still travel as JSON, so
they have to be plain data: strings, numbers, booleans, and arrays and objects
of those. A date, a function or `children` won't work.

This page now loads React as well. That's 191 kB, or 56 kB compressed. Your
other pages still don't load any script.

([Svelte, Vue and Preact](./other-framework.md) work too.)

## On every page

Put the `Island` in your shell, and the function in `src/pack.ts`. Every page
loads that pack, and then its own, if it has one. Here's a function that opens
and closes a menu:

```ts
import { pack } from 'hardkopy/declaration/pack';
import './global.css';

export default pack(import.meta, {
  Menu: (el) => {
    const nav = el.querySelector('nav');
    el.querySelector('button')?.addEventListener('click', () => {
      if (nav) nav.hidden = !nav.hidden;
    });
  },
});
```

In `src/shell.tsx`, import `Island` from `hardkopy/build-library/island`. Then
put it around [your menu](./shell.md) and a button:

```tsx
<Island name="Menu">
  <button type="button">Menu</button>
  <nav hidden>{/* your links */}</nav>
</Island>
```

You don't need any of this for somebody else's script, such as one that counts
your visitors. That's an ordinary `<script>` in the shell:

```tsx
<script defer src="https://stats.example.com/script.js" />
```

## When it doesn't work

- The build says `document is not defined`, or it stops at `window` or
  `localStorage`. That's because the build runs your pack and your React
  components too, and none of those exist there. Only use them inside your
  functions. In a React component, only use them in `useEffect`, or when
  something is clicked.
- A script works in `npm run dev`, but your published site doesn't load it.
  That's because your pack imports the script, but has no functions. From a pack
  like that, the build only takes the stylesheets. Put the code in a function,
  such as `Counter` above, and put an `Island` with the same name on the page.
- A page with one small function loads 200 kB. That's because its pack imports
  something from a page's `index.tsx`, and that can bring all of React along.
  Put what they share in a file of its own.
- A React part shows up, and disappears again. That's because one of its props
  isn't plain data.
- The browser's console says `hydration recovered`. That's because a React part
  looks different in the browser from what the build made. That happens when it
  shows the time, or a random number. Start with a fixed value, and change it in
  `useEffect`.
- The build warns you about `node:path`, and your function or your React part
  does nothing. That's because it uses `routeTo` or markdown, or imports a page
  that does. Those only work when you build. Call `routeTo` in the page, and
  pass the URL in the `props`.
