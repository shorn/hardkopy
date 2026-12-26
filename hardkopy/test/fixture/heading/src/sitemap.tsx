/* Headings from markdown, and links to them: two .md files and a template on one
   page, with the same heading in both files, a second page that links to the
   first one's, a third one where something else has a heading's id, and a fourth
   one with a template on it twice. Every page also has what only looks like an
   element: a text in a script, with an id and a dead link. The empty <style/>
   doesn't start anything that hides the rest of the page. */
import type { ReactNode } from 'react';
import type { Sitemap } from '#hardkopy/declaration/sitemap.ts';
import * as api from './api/index.tsx';
import * as clash from './clash/index.tsx';
import First from './first.md';
import { md } from './md-vocabulary.tsx';
import { Methods } from './methods.tsx';
import * as other from './other/index.tsx';
import Second from './second.md';

interface Metadata {
  title: string;
}

const shell = (body: ReactNode, metadata: Metadata): ReactNode => (
  <html lang="en">
    <head>
      <title>{metadata.title}</title>
    </head>
    <body>
      <p dangerouslySetInnerHTML={{ __html: '<svg><style/></svg>' }} />
      {body}
      <script dangerouslySetInnerHTML={{ __html: `const row = '<a id="per-m" href="/' + 1 + '">';` }} />
      <style dangerouslySetInnerHTML={{ __html: 'body {}' }} />
    </body>
  </html>
);

const version = '2.0';

const Home = () => (
  <>
    <First />
    <Second />
    {md`## Version ${version} notes`}
  </>
);

export default {
  pageRoot: new URL('.', import.meta.url).href,
  pages: [{ src: import.meta, metadata: { title: 'Headings' }, body: Home }, other, clash, { ...api, body: Methods }],
  shell,
} satisfies Sitemap<Metadata>;
