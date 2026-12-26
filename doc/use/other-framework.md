# Svelte, Vue and Preact

You write your pages in TSX and markdown, but [the interactive
parts](./interactive.md) can be made with another framework. One reason to do
that is the size. With a small Svelte component, a page loads about 33 kB of
script, before compression. With Vue it's 69 kB, with Preact 14 kB, and with
React 190 kB.

Every framework has a function that turns a component into HTML without a
browser, and another one that brings that HTML to life in the browser. Your page
calls the first one, and the page's pack calls the second one, just as [with
React](./interactive.md).

As with React, the props have to be plain data: strings, numbers, booleans, and
arrays and objects of those. A `<style>` in a Svelte or Vue component works.

## Svelte

```
npm install --save-dev svelte @sveltejs/vite-plugin-svelte
```

Add its plugin in `vite.config.ts`, and restart `npm run dev`:

```ts
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { markdownPlugin } from 'hardkopy/tooling/markdown-plugin';

export default defineConfig({
  plugins: [svelte(), markdownPlugin({ vocabulary: '/src/md-vocabulary.tsx' })],
});
```

Put your component beside the page, as `Counter.svelte`. It's an ordinary Svelte
component, and this one takes `start` as a prop. This is the page,
`src/page/counter/index.tsx`:

```tsx
import { render } from 'svelte/server';
import { Island } from 'hardkopy/build-library/island';
import Counter from './Counter.svelte';

const props = { start: 5 };

export const src = import.meta;

export const metadata = { title: 'Counter' };

export const body = () => (
  <Island name="Counter" props={props} html={render(Counter, { props }).body} />
);

export { default as pack } from './pack.ts';
```

And this is the pack, `src/page/counter/pack.ts`:

```ts
import { hydrate } from 'svelte';
import { pack } from 'hardkopy/declaration/pack';
import Counter from './Counter.svelte';

export default pack(import.meta, {
  Counter: (el, props) => {
    hydrate(Counter, { target: el, props: props as { start: number } });
  },
});
```

(tsc doesn't look inside a `.svelte` file, so it doesn't notice if the props are
wrong.)

## Vue

Install `vue` and `@vitejs/plugin-vue`, and add `vue()` to the plugins. The rest
is almost the same. But the function that makes the HTML is async, and a page's
`body` can't be async. So make the HTML at the top of the page's file:

```tsx
import { createSSRApp } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { Island } from 'hardkopy/build-library/island';
import Counter from './Counter.vue';

const props = { start: 5 };
const html = await renderToString(createSSRApp(Counter, props));

export const src = import.meta;

export const metadata = { title: 'Counter' };

export const body = () => <Island name="Counter" props={props} html={html} />;

export { default as pack } from './pack.ts';
```

In the pack, start the component like this, with `createSSRApp` from `vue`:

```ts
Counter: (el, props) => {
  createSSRApp(Counter, props as { start: number }).mount(el);
},
```

tsc doesn't know what a `.vue` file is. To make it accept `.vue` files, put this
in `src/vue.d.ts`:

```ts
declare module '*.vue' {
  import type { DefineComponent } from 'vue';
  const component: DefineComponent<Record<string, unknown>>;
  export default component;
}
```

## Preact

Install `preact` and `preact-render-to-string`. You don't need a plugin. The
component's file has to start with this line, so that its TSX is for Preact and
not for React:

```tsx
/** @jsxImportSource preact */
```

In the page, use `html={render(h(Counter, props))}`, with `render` from
`preact-render-to-string` and `h` from `preact`. In the pack, start it like
this:

```ts
Counter: (el, props) => hydrate(h(Counter, props as { start: number }), el),
```

`hydrate` and `h` both come from `preact`.
