/* One transform of each kind. What the page looks like after them is in
   test/transform.test.ts. */
import type { Metadata } from './metadata.ts';
import type { Check, Transform } from '#hardkopy/declaration/sitemap.ts';
import {
  eachElement,
  eachLink,
  openInNewTab,
  type Link,
} from '#hardkopy/declaration/transform.tsx';

export const transforms: readonly Transform<Metadata>[] = [
  openInNewTab(<span role="img" aria-label="(opens in a new tab)" />),
  eachLink(({ props, leadsTo }: Link<Metadata>) => <a title={leadsTo?.metadata.title} {...props} />),
  eachElement('main', ({ children, ...props }) => (
    <main {...props} className="changed">
      {children}
      <p>added</p>
    </main>
  )),
];

export const checks: readonly Check<Metadata>[] = [];
