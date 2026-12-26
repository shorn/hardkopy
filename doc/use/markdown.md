# Markdown

To write a page in markdown, put the `.md` file in the page's folder, and export
it as the `body`. This is `src/page/help/index.tsx`, with `help.md` beside it:

```tsx
export const src = import.meta;

export const metadata = { title: 'Help' };

export { default as body } from './help.md';
```

(If you don't have a `src/md-vocabulary.tsx` yet, [set up markdown](./set-up.md)
first.)

## What it can't do

It's plain CommonMark, without the things that GitHub adds. So there are no
tables, no `~~strikethrough~~`, no `- [ ]` task lists and no footnotes. You
usually don't get an error for those. The characters that you typed just show up
on the page.

- A bare URL isn't a link. Write `<https://example.com>`.
- There's no front matter. The title and so on are in the page's `index.tsx`.
- HTML is thrown away. In the middle of a sentence, you only lose the tags, so
  `Press <kbd>Ctrl</kbd>` becomes "Press Ctrl". But when a line starts with a
  tag such as `<div>` or `<table>`, everything is gone from there to the next
  empty line. You don't get an error for that either.

## A table, or anything else that markdown can't do

Write that part in TSX. When you import a `.md` file, you get a component. So
you can make two files out of your `.md` file, and put a table between them, in
the page's `index.tsx`:

```tsx
import Intro from './intro.md';
import Terms from './terms.md';

export const src = import.meta;

export const metadata = { title: 'Pricing' };

export const body = () => (
  <>
    <Intro />
    <table>
      <tbody>
        <tr>
          <th>Up to 10 people</th>
          <td>$5</td>
        </tr>
        <tr>
          <th>More than that</th>
          <td>$20</td>
        </tr>
      </tbody>
    </table>
    <Terms />
  </>
);
```

## Code in colour

Hardkopy can colour your code when it builds the site, so the page doesn't need
a script for it. You don't have to install anything. Say which theme and which
languages you want, with one more line in `script/site.ts`:

```ts
export const site: BuildOptions = {
  root: resolve(import.meta.dirname, '..'),
  sitemap: 'src/sitemap.tsx',
  highlight: { theme: 'github-light', langs: ['ts', 'tsx', 'sh'] },
};
```

`src/md-vocabulary.tsx` says which HTML a block of code gets. Replace that file
with this one, which adds the colours:

```tsx
import { useHighlight } from 'hardkopy/build-library/highlight';
import { markdown } from 'hardkopy/build-library/markdown';

export function CodeBlock({ code = '', lang = 'text' }: { code?: string; lang?: string }) {
  const highlight = useHighlight();
  return <div dangerouslySetInnerHTML={{ __html: highlight(code.trimEnd(), lang) }} />;
}

export const { md, compileMd } = markdown({
  link: ({ href, title, children }) => (
    <a href={href} title={title}>
      {children}
    </a>
  ),
  inlineCode: ({ children }) => <code>{children}</code>,
  codeBlock: (props) => <CodeBlock {...props} />,
});
```

And add this to `src/global.css`, for long lines:

```css
pre {
  overflow-x: auto;
  padding: 1rem;
}
```

Restart `npm run dev`. It only reads `script/site.ts` when it starts.

Now a block of code that starts with ` ```ts ` is in colour. If a language isn't
in `langs`, you get an error, so add it there. In a TSX page, import `CodeBlock`
from `../../md-vocabulary.tsx`, and write
`<CodeBlock lang="sh" code="npm run dev" />`.

[Shiki](https://shiki.style) does the colouring. This prints the names of its
themes and languages:

```
node -e "import('shiki').then((s) => console.log(Object.keys(s.bundledThemes).join(' ') + '\n\n' + Object.keys(s.bundledLanguages).join(' ')))"
```

`highlight` only takes one theme. So if your site has a dark mode, the colours
of the code stay the same.

## A bit of markdown in a TSX page

Use `md` for that. You can put values in it:

```tsx
import { md } from '../../md-vocabulary.tsx';

const price = '$5';

export const src = import.meta;

export const metadata = { title: 'Pricing' };

export const body = () => md`
  # Pricing

  It costs **${price}** a month. If that's too much, [ask us](/contact).
`;
```

(`md` takes the indentation off.)

A link in there has to go to a URL that starts with `/` or `#`, or to another
website. A link to another page's file comes out broken, and so does an image.
You don't get an error. Write those in TSX, for example with
[`routeTo`](./link.md): `${<a href={routeTo(contact)}>ask us</a>}`.

## Other HTML for links, code and images

If you want other HTML for links or code, change it in `src/md-vocabulary.tsx`.
For images, add an `image` function there, next to `link`:

```tsx
  image: ({ src, alt, title }) => <img src={src} alt={alt} title={title} loading="lazy" />,
```

There's no function for anything else, such as headings and lists. A list is a
plain `<ul>`, and a heading is an `<h2>` with an `id`, so that
[a link can go to it](./link.md). The rest is up to [your styles](./style.md).
