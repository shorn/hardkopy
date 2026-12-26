/* A blog that keeps a draft out of its list of pages, and has to import the draft
   to know that it is one. So the build meets three pictures:
   - post/Q&A.png, on the page of a post, where its name is escaped
   - island/late.gif, which only a script shows
   - draft/unfinished.webp, on the draft, which nobody should get to see yet */
import type { ReactNode } from 'react';
import type { PackAssets, Page, Sitemap } from '#hardkopy/declaration/sitemap.ts';
import * as draft from './draft/index.tsx';
import * as post from './post/index.tsx';
import sitePack from './pack.ts';

export interface Metadata {
  title: string;
  isDraft: boolean;
}

const posts: Page<Metadata>[] = [post, draft];

const shell = (body: ReactNode, metadata: Metadata, assets: PackAssets): ReactNode => (
  <html lang="en">
    <head>
      <title>{metadata.title}</title>
    </head>
    <body>
      {body}
      {assets.scripts.map((src) => (
        <script key={src} type="module" src={src} />
      ))}
    </body>
  </html>
);

export default {
  pageRoot: new URL('.', import.meta.url).href,
  pages: posts.filter((page) => !page.metadata.isDraft),
  shell,
  pack: sitePack,
} satisfies Sitemap<Metadata>;
