# A blog

Hardkopy has no blog built in. A post is a page with a date, and you write the
list of posts yourself.

First, make room for a date and a summary in the metadata, in `src/shell.tsx`.
(If there's a `description` in there already, leave that line as it is.)

```tsx
export interface Metadata {
  title: string;
  /** What the page is about, in a sentence. */
  description?: string;
  /** For a blog post: the day it came out, such as 2026-12-20. */
  published?: string;
}
```

## The posts

A post is a page like any other. This one is
`src/page/blog/first-post/index.tsx`:

```tsx
import type { Metadata } from '../../../shell.tsx';

export const src = import.meta;

export const metadata = {
  title: 'First post',
  description: 'Why this blog exists.',
  published: '2026-11-02',
} satisfies Metadata;

export { default as body } from './first-post.md';
```

(Write `satisfies` here, and not `metadata: Metadata`. Then TypeScript knows
that this post has a date and a description. The feed further down needs both.)

The text is beside it, in `first-post.md`:

```md
# First post

Hello. This blog exists because everybody has one.
```

Write a second post in the same way. Then make a list of them, in
`src/posts.ts`:

```ts
import * as firstPost from './page/blog/first-post/index.tsx';
import * as secondPost from './page/blog/second-post/index.tsx';

/** The blog posts, newest first. */
export const posts = [
  { route: '/blog/second-post', page: secondPost },
  { route: '/blog/first-post', page: firstPost },
];
```

The front page of your blog shows that list. This is `src/page/blog/index.tsx`:

```tsx
import { routeTo } from 'hardkopy/build-library/route';
import { posts } from '../../posts.ts';

export const src = import.meta;

export const metadata = { title: 'Blog' };

export const body = () => (
  <>
    <h1>Blog</h1>
    <ul>
      {posts.map(({ route, page }) => (
        <li key={route}>
          {page.metadata.published}: <a href={routeTo(page.src)}>{page.metadata.title}</a>
        </li>
      ))}
    </ul>
  </>
);
```

(The link uses `routeTo(page.src)` and not `route`, so that it's also right
[when your site is in a folder of its domain](./publish.md), such as
`https://acme.github.io/my-site`.)

All of these pages also have to be in `src/sitemap.tsx`, along with the ones
that you have already:

```tsx
import * as blog from './page/blog/index.tsx';
import { posts } from './posts.ts';

export default {
  pages: [
    { route: '/', ...home },
    { route: '/help', ...help },
    { route: '/blog', ...blog },
    ...posts.map(({ route, page }) => ({ route, ...page })),
  ],
```

From now on, a new post only has to go in `src/posts.ts`.

To show the date on the post itself, put this in your shell, above `{body}`:

```tsx
{metadata.published && <p>{metadata.published}</p>}
```

## A feed

A feed is a file that feed readers look at, to see if you've written anything
new. The links in it have to be full addresses, with `https://`. So first add
the address of your site to `script/site.ts`, below `sitemap`, as in
`canonicalBase: 'https://www.example.com',`. ([Publishing](./publish.md) says more
about that.)

Then add this to the sitemap, next to `pages`:

```tsx
  feeds: [
    {
      path: '/blog.atom',
      title: 'The Acme blog',
      author: 'Acme',
      entries: posts.map(({ route, page: { metadata } }) => ({
        title: metadata.title,
        link: route,
        published: metadata.published,
        updated: metadata.published,
        summary: metadata.description,
      })),
    },
  ],
```

And add this to the `<head>` in your shell, so that feed readers find it:

```tsx
<link
  rel="alternate"
  type="application/atom+xml"
  title="The Acme blog"
  href={`${import.meta.env.BASE_URL}blog.atom`}
/>
```

The feed has the title, the date and the summary of each post, and a link to it.
Hardkopy puts the address of your site in front of the `link`. You can't put the
HTML of the whole post in.

Only the build makes the feed. So it isn't there in `npm run dev`, but it is in
`npm run preview`.

## A post that isn't finished

You can keep a post out of the published site, and still see it in
`npm run dev`. The build sets `NODE_ENV` to `production`, unless you've set it
to something else yourself. So `src/posts.ts` can look at that:

```ts
import * as firstPost from './page/blog/first-post/index.tsx';
import * as secondPost from './page/blog/second-post/index.tsx';
import * as thirdPost from './page/blog/third-post/index.tsx';

const isBuild = process.env['NODE_ENV'] === 'production';

/** The blog posts, newest first. */
export const posts = [
  ...(isBuild ? [] : [{ route: '/blog/third-post', page: thirdPost }]),
  { route: '/blog/second-post', page: secondPost },
  { route: '/blog/first-post', page: firstPost },
];
```
