/* What's in the menu, in this order. A page doesn't have to be here: it's on the site
   anyway, and the search finds it. */
import type { Metadata } from '#src/metadata.ts';
import * as home from '#src/page/index.tsx';
import * as example from '#src/page/example/index.tsx';
import * as enhancement from '#src/page/example/enhancement/index.tsx';
import * as hydration from '#src/page/example/hydration/index.tsx';
import * as javascript from '#src/page/intro/javascript.tsx';
import * as limitations from '#src/page/intro/limitations.tsx';
import * as what from '#src/page/intro/what.tsx';
import * as why from '#src/page/intro/why.tsx';
import * as design from '#src/page/design/index.tsx';
import * as alternatives from '#src/page/design/alternatives/index.tsx';
import * as decisions from '#src/page/design/decisions/index.tsx';
import * as goal from '#src/page/design/goal/index.tsx';
import * as lifecycle from '#src/page/design/lifecycle/index.tsx';
import * as model from '#src/page/design/model/index.tsx';
import * as outputFormat from '#src/page/design/output-format/index.tsx';
import * as rules from '#src/page/design/rules/index.tsx';
import * as siteAnatomy from '#src/page/design/site-anatomy/index.tsx';
import * as transform from '#src/page/design/transform/index.tsx';
import * as vision from '#src/page/design/vision/index.tsx';
import * as websiteLifecycle from '#src/page/design/website-lifecycle/index.tsx';

export interface MenuGroup {
  /** The heading above the group. */
  title: string;
  pages: readonly { src: ImportMeta; metadata: Metadata }[];
}

export const menuGroups: readonly MenuGroup[] = [
  { title: 'Introduction', pages: [home, what, why, javascript, limitations] },
  { title: 'Examples', pages: [example, enhancement, hydration] },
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
      transform,
      rules,
      decisions,
      vision,
      alternatives,
    ],
  },
];
