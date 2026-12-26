# Set up a site

You need git, and node 26. (Older versions work too, back to 22.18, but npm
prints a warning.)

There's no command that makes a project for you, and the hello-world example in
the repo is too small to start from. You copy fourteen small files into an empty
folder instead, and two more if you want markdown. Most of them you won't open
again.

## The home page

The first four files go right in that folder. This is `package.json`:

```json
{
  "name": "my-site",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "node script/prepare.ts && node script/dev.ts",
    "check": "node script/prepare.ts && tsc",
    "build": "node script/prepare.ts && node script/build.ts",
    "preview": "npm run build && node script/preview.ts"
  },
  "devDependencies": {
    "@types/node": "25.9.3",
    "@types/react": "19.2.17",
    "hardkopy": "github:shorn/hardkopy#main",
    "react": "19.2.7",
    "react-dom": "19.2.7",
    "typescript": "6.0.3",
    "vite": "8.1.7"
  },
  "allowScripts": {
    "github:shorn/hardkopy": true
  }
}
```

Hardkopy isn't in npm's registry. npm gets it from GitHub, and compiles it on
your machine. (The `allowScripts` part keeps npm from warning you about the
compiling.) [What that means for you](./update.md) can wait until later.

Newer versions of npm don't get anything from git unless you allow it. So you
also need an `.npmrc`, with this one line:

```ini
allow-git=root
```

Then a `.gitignore`:

```
node_modules
out
```

And `tsconfig.json`:

```json
{
  "compilerOptions": {
    "noEmit": true,
    "strict": true,
    "module": "NodeNext",
    "allowImportingTsExtensions": true,
    "jsx": "react-jsx",
    "types": ["node", "vite/types/importMeta.d.ts"],
    "allowArbitraryExtensions": true,
    "rootDirs": ["src", "out/sidecar"]
  }
}
```

That's for your editor and for `npm run check`. The build only takes `jsx` from
it, and leaves the checking to them. `allowArbitraryExtensions` and `rootDirs`
are there because you're going to import stylesheets, markdown and images, and
TypeScript doesn't know what those are. Hardkopy writes a small type file for
each of them in `out/sidecar`, and these two settings tell TypeScript to look
there.

There's no `hardkopy` command either. Hardkopy is a few functions, and you call
them from scripts of your own. The scripts share their settings, in
`script/site.ts`:

```ts
import { resolve } from 'node:path';
import type { BuildOptions } from 'hardkopy/tooling/build';

export const site: BuildOptions = {
  root: resolve(import.meta.dirname, '..'),
  sitemap: 'src/sitemap.tsx',
};
```

Four scripts use those settings, and they look alike. `script/prepare.ts` writes
the type files:

```ts
import { prepare } from 'hardkopy/tooling/prepare';
import { site } from './site.ts';

await prepare(site);
```

`script/dev.ts` shows you the site while you work on it:

```ts
import { dev } from 'hardkopy/tooling/dev';
import { site } from './site.ts';

await dev(site);
```

`script/build.ts` makes the finished site:

```ts
import { build } from 'hardkopy/tooling/build';
import { site } from './site.ts';

await build(site);
```

And `script/preview.ts` shows you the finished site:

```ts
import { preview } from 'hardkopy/tooling/preview';
import { site } from './site.ts';

preview(site);
```

Now the site itself. `src/sitemap.tsx` is the list of its pages, and says what
they all share:

```tsx
import type { Sitemap } from 'hardkopy/declaration/sitemap';
import { shell, type Metadata } from './shell.tsx';
import sitePack from './pack.ts';
import * as home from './page/index.tsx';

export default {
  pages: [{ route: '/', ...home }],
  shell,
  pack: sitePack,
} satisfies Sitemap<Metadata>;
```

`src/shell.tsx` is the HTML that goes around every page:

```tsx
import type { Shell } from 'hardkopy/declaration/sitemap';

/** What every page says about itself. */
export interface Metadata {
  title: string;
}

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
      {body}
      {assets.scripts.map((src) => (
        <script key={src} type="module" src={src} />
      ))}
    </body>
  </html>
);
```

Hardkopy fills in the two `assets` lists. Keep both, even though you don't have
any scripts yet. In `npm run dev`, your styles come with the scripts. So if you
leave out `assets.stylesheets`, your site looks right while you work on it, but
not once you've published it.

`src/pack.ts` says what every page loads in the browser. So far that's one
stylesheet:

```ts
import { pack } from 'hardkopy/declaration/pack';
import './global.css';

export default pack(import.meta, {});
```

(The `{}` is for [code that runs in the browser](./interactive.md).)

Here's a stylesheet to start with, `src/global.css`:

```css
body {
  max-width: 40rem;
  margin: 2rem auto;
  padding: 0 1rem;
  font: 1rem/1.6 system-ui, sans-serif;
}
```

And the last one is the home page, `src/page/index.tsx`:

```tsx
export const src = import.meta;

export const metadata = { title: 'Acme' };

export const body = () => <h1>Acme</h1>;
```

Now run it:

```
npm install
npm run dev
```

(If npm stops with the error `EALLOWGIT`, although you have the `.npmrc`, your
version of npm has a bug. `npm install --global npm` gets you a newer one.)

Open <http://localhost:5173>. Then change the heading and save the file, and the
browser shows the new one.

## A page in markdown

Markdown needs two files of its own, which you only make once. The first is
`vite.config.ts`, next to `package.json`. Hardkopy uses Vite to load your files,
and this tells Vite what to do with markdown:

```ts
import { defineConfig } from 'vite';
import { markdownPlugin } from 'hardkopy/tooling/markdown-plugin';

export default defineConfig({
  plugins: [markdownPlugin({ vocabulary: '/src/md-vocabulary.tsx' })],
});
```

The other one, `src/md-vocabulary.tsx`, says which HTML you want for links, for
`code` in a sentence, and for blocks of code. These are as plain as it gets:

```tsx
import { markdown } from 'hardkopy/build-library/markdown';

export const { md, compileMd } = markdown({
  link: ({ href, title, children }) => (
    <a href={href} title={title}>
      {children}
    </a>
  ),
  inlineCode: ({ children }) => <code>{children}</code>,
  codeBlock: ({ code }) => (
    <pre>
      <code>{code}</code>
    </pre>
  ),
});
```

(Hardkopy uses `compileMd` for your `.md` files. You can use `md` for [a bit of
markdown in a TSX page](./markdown.md).)

If `npm run dev` is still running, stop it and start it again. It doesn't notice
a new `vite.config.ts`.

Now the page. Every page has a folder of its own, with an `index.tsx` in it. In
this one, `src/page/help/index.tsx`, the `body` comes from a markdown file:

```tsx
export const src = import.meta;

export const metadata = { title: 'Help' };

export { default as body } from './help.md';
```

Put the text beside it, in `src/page/help/help.md`:

```md
# Help

There isn't any yet. Go back to the [home page](../index.tsx).
```

The link goes to the other page's file, so your editor can open it. The build
turns the link into the page's URL.

And every page has to be in the list. This is the whole of `src/sitemap.tsx`
again, with the new page in it:

```tsx
import type { Sitemap } from 'hardkopy/declaration/sitemap';
import { shell, type Metadata } from './shell.tsx';
import sitePack from './pack.ts';
import * as home from './page/index.tsx';
import * as help from './page/help/index.tsx';

export default {
  pages: [
    { route: '/', ...home },
    { route: '/help', ...help },
  ],
  shell,
  pack: sitePack,
} satisfies Sitemap<Metadata>;
```

Now your help page is at <http://localhost:5173/help>. If you forget to put a
page in the list, it isn't on your site, and nothing tells you.

When you've just added a stylesheet, a markdown file or an image, your editor
may say that there's no such file. That goes away as soon as `npm run dev` or
`npm run check` has written the type file.

## Before you publish

```
npm run check
npm run preview
```

`npm run check` finds type errors, but not broken links. `npm run preview`
builds your site, and that finds broken links, but not type errors. So you need
both.

It then shows you the result at <http://localhost:4173>. It doesn't follow your
edits, so after a change you have to run it again. (If `npm run dev` is still
running, you also get a red line about a WebSocket port. Ignore that.)

The files are in `out/site/`. Don't open those straight from the disk. All the
URLs in them start with `/`, so the browser wouldn't find your styles or your
other pages.

That's all the setting up there is. From here, look things up when you need
them:

- [Pages](./page.md): add, move and remove them, and change their titles
- [Links](./link.md) to pages, headings and files
- [Markdown](./markdown.md): what it can and can't do, and code in colour
- [Styles](./style.md): fonts, Tailwind, and styles for one page
- [Images](./image.md) and other files, such as a favicon
- [The HTML around every page](./shell.md), such as a menu
- [Something interactive](./interactive.md)
- [A blog](./blog.md), with a feed
- [Publishing](./publish.md), and what to do if your site is in a folder of its
  domain
- [Updating Hardkopy](./update.md), and [changing it](./fork.md)
