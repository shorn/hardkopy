import type { Sitemap } from 'hardkopy/declaration/sitemap';
import * as home from './page/index.tsx';

/* The sitemap describes the whole site. Hardkopy reads it to find out which pages
   there are, and writes an HTML file for each one. It isn't the sitemap.xml that
   search engines read. */
export default {
  // A page that isn't in this list isn't in the build output.
  pages: [{ route: '/', ...home }],
  // The HTML around the page.
  layout: (body, { title }) => (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{title}</title>
      </head>
      <body>{body}</body>
    </html>
  ),
} satisfies Sitemap<{ title: string }>;
