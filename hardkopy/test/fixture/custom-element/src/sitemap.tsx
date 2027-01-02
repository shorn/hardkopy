/* A page with attributes that the tree of a page would change, because they have
   nearly the name or the value of a standard one (internal/page/page-tree.ts). */
import type { ReactNode } from 'react';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';

const layout = (body: ReactNode): ReactNode => (
  <html lang="en">
    <head>
      <title>custom element</title>
    </head>
    <body>{body}</body>
  </html>
);

const html = `<my-chart dataset="x" datasource="/api?a=1&amp;b=&quot;2&quot;" data--foo="1" \
data-row-count="3" classname="c" class="d" htmlfor="h" checked="checked" height="010">\
<p>inside</p><my-axis datamin="0"></my-axis></my-chart>\
<a download="download" href="/">save</a><a download="a.txt" href="/">save</a>`;

export default {
  pages: [
    {
      route: '/',
      src: import.meta,
      metadata: {},
      body: () => <main dangerouslySetInnerHTML={{ __html: html }} />,
    },
  ],
  layout,
} satisfies Sitemap<object>;
