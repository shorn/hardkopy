/* The derived Atom document, every entry shape in one feed: a mapped page
   entry (updated falls back to published), a mapped entry with its own
   updated, and a literal entry that is its own announcement — no page behind
   it, so it carries id and content instead of a link, and its text exercises
   the escaping. The contract family builds this with a canonicalBase; built
   without one, the same feeds row is the refusal (internal/site/document.ts). */
import type { ReactNode } from 'react';
import type { FeedEntry } from '#hardkopy/declaration/feed.ts';
import type { Page, Sitemap } from '#hardkopy/declaration/sitemap.ts';
import secondBody, { src as secondSrc } from './second/index.tsx';

interface Metadata {
  title: string;
  published: string;
  updated?: string;
  blurb: string;
}

const layout = (body: ReactNode, metadata: Metadata): ReactNode => (
  <html lang="en">
    <head>
      <title>{metadata.title}</title>
    </head>
    <body>{body}</body>
  </html>
);

const pages: Page<Metadata>[] = [
  {
    route: '/', src: import.meta,
    metadata: { title: 'Feed home', published: '2026-01-05', blurb: 'The home page.' },
    body: () => <h1>home</h1>,
  },
  {
    route: '/second',
    src: secondSrc,
    metadata: {
      title: 'Second',
      published: '2026-02-10',
      updated: '2026-03-01',
      blurb: 'The second page.',
    },
    body: secondBody,
  },
];

const entry = ({ route, metadata }: Page<Metadata>): FeedEntry => ({
  title: metadata.title,
  link: route,
  published: metadata.published,
  updated: metadata.updated ?? metadata.published,
  summary: metadata.blurb,
});

export default {
  pages,
  layout,
  siteUrls: ['https://feed.example', 'https://example.com'],
  feeds: [
    {
      path: '/feed/site.atom',
      title: 'Feed fixture',
      author: 'Fixture Author',
      entries: [
        ...pages.map(entry),
        {
          title: "An announcement & a <test>",
          id: 'urn:fixture:announce-1',
          updated: '2026-04-01',
          content: "The update itself — <escaped> & 'quoted'.",
        },
      ],
    },
  ],
} satisfies Sitemap<Metadata>;
