/* Every page of the site, in the groups and the order that the menu lists them. A
   new page needs a row in one of the groups, and nothing else registers it. */
import type { Page } from 'hardkopy/declaration/sitemap';
import type { Metadata } from '#src/metadata.ts';
import * as home from '#src/page/index.tsx';
import * as what from '#src/page/intro/what/index.tsx';
import * as why from '#src/page/intro/why/index.tsx';
import * as design from '#src/page/design/index.tsx';
import * as alternatives from '#src/page/design/alternatives/index.tsx';
import * as decisions from '#src/page/design/decisions/index.tsx';
import * as goal from '#src/page/design/goal/index.tsx';
import * as lifecycle from '#src/page/design/lifecycle/index.tsx';
import * as model from '#src/page/design/model/index.tsx';
import * as outputFormat from '#src/page/design/output-format/index.tsx';
import * as rules from '#src/page/design/rules/index.tsx';
import * as siteAnatomy from '#src/page/design/site-anatomy/index.tsx';
import * as vision from '#src/page/design/vision/index.tsx';
import * as websiteLifecycle from '#src/page/design/website-lifecycle/index.tsx';

export interface PageGroup {
  /** The heading above the group in the menu. */
  title: string;
  pages: readonly Page<Metadata>[];
}

export const pageGroups: readonly PageGroup[] = [
  { title: 'Introduction', pages: [home, what, why] },
  {
    title: 'Design docs',
    pages: [
      design,
      goal,
      siteAnatomy,
      websiteLifecycle,
      model,
      lifecycle,
      outputFormat,
      rules,
      decisions,
      vision,
      alternatives,
    ],
  },
];

export const pageTable: readonly Page<Metadata>[] = pageGroups.flatMap(({ pages }) => pages);
