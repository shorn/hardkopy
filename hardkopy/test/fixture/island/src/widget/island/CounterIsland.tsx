/* The build-time emitter, and the pin tying the container's name to the bundle
   that activates it. */
import { reactIsland } from '#hardkopy/build-library/island.tsx';
// Type-only, so it is erased: no runtime cycle with the bundle that activates it.
import type widgetBundle from './bundle.ts';
import Counter from './Counter';

export const CounterIsland = reactIsland(
  'Counter' satisfies keyof typeof widgetBundle.islands,
  Counter,
);
