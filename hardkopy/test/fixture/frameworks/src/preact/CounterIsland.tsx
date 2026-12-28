/* The build-time emitter. The markup comes from Preact's own server renderer
   through the container's `html` form, because React cannot render a Preact
   tree; this file itself is ordinary page JSX. */
import { h } from 'preact';
import { render } from 'preact-render-to-string';
import { Island } from '#hardkopy/build-library/island.tsx';
// Type-only, so it is erased: no runtime cycle with the bundle that activates it.
import type preactBundle from './bundle.ts';
import Counter from './Counter';

export function PreactCounterIsland({ start = 0 }: { start?: number }) {
  return (
    <Island
      name={'PreactCounter' satisfies keyof typeof preactBundle.islands}
      props={{ start }}
      html={render(h(Counter, { start }))}
    />
  );
}
