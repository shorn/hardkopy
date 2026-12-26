# Styles

If you import a stylesheet in a page or in the shell, nothing happens. There are
no styles, and there's no error. A stylesheet only gets to the browser if a pack
imports it.

## For every page

Import the stylesheet in `src/pack.ts`. Every page loads that pack, because
`src/sitemap.tsx` has `pack: sitePack` in it:

```ts
import { pack } from 'hardkopy/declaration/pack';
import './global.css';
import './menu.css';

export default pack(import.meta, {});
```

## For one page

Give the page a pack of its own, with the stylesheet beside it. This is
`src/page/pricing/pack.ts`:

```ts
import { pack } from 'hardkopy/declaration/pack';
import './pricing.css';

export default pack(import.meta, {});
```

Then add this line to the page, `src/page/pricing/index.tsx`:

```tsx
export { default as pack } from './pack.ts';
```

The page now loads `global.css` first, and then `pricing.css`. Other pages don't
load `pricing.css`. (For the home page, the pack is `src/page/pack.ts`.)

When you load a page in `npm run dev`, it has no styles for a moment. That
doesn't happen on your published site.

## Fonts

Many free fonts are on npm, in packages whose names start with `@fontsource/`:

```
npm install --save-dev @fontsource/inter
```

In `src/pack.ts`, import the weights that you want to use:

```ts
import { pack } from 'hardkopy/declaration/pack';
import '@fontsource/inter/400.css';
import '@fontsource/inter/700.css';
import './global.css';

export default pack(import.meta, {});
```

Then use the font in your stylesheet, for example with
`font: 1rem/1.6 Inter, sans-serif`. The font files become part of your site, so
your visitors don't get them from somebody else's server.

If you have a font as a file, put it in `src`, and point to it from your
stylesheet:

```css
@font-face {
  font-family: Inter;
  src: url('./font/inter.woff2') format('woff2');
  font-display: swap;
}
```

That path starts at the stylesheet, so in `src/global.css` it means
`src/font/inter.woff2`. Background images work the same way. Don't put fonts or
background images in `public`. `npm run dev` shows them, but the build refuses
them.

## Tailwind

```
npm install --save-dev tailwindcss @tailwindcss/vite
```

Add it to the plugins in `vite.config.ts`:

```ts
import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import { markdownPlugin } from 'hardkopy/tooling/markdown-plugin';

export default defineConfig({
  plugins: [tailwindcss(), markdownPlugin({ vocabulary: '/src/md-vocabulary.tsx' })],
});
```

Put this at the top of `src/global.css`, and restart `npm run dev`:

```css
@import 'tailwindcss';
```

## Sass and CSS modules

Sass works after `npm install --save-dev sass`. But tsc doesn't know what a
`.scss` file is, so you also need `"noUncheckedSideEffectImports": false` in the
`compilerOptions` in `tsconfig.json`.

CSS modules don't work in a page. The elements get the class names, but the
styles don't get to the browser. In [a React component that runs in the
browser](./interactive.md) they do work, but `npm run check` complains about the
import.
