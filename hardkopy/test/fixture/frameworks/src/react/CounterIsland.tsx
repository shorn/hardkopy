/* The build-time emitter, and the pin tying the container's name to the bundle
   that activates it. */
import { reactIsland } from '#hardkopy/build-library/island.tsx';
// Type-only, so it is erased: no runtime cycle with the bundle that activates it.
import type reactBundle from './bundle.ts';
import Counter from './Counter';

export const ReactCounterIsland = reactIsland(
  'ReactCounter' satisfies keyof typeof reactBundle.islands,
  Counter,
);
