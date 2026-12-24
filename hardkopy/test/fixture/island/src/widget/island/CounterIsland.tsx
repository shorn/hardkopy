/* The build-time emitter, and the pin tying the container's name to the pack
   that activates it. */
import { reactIsland } from '#hardkopy/build-library/island.tsx';
// Type-only, so it is erased: no runtime cycle with the pack that activates it.
import type widgetPack from './pack.ts';
import Counter from './Counter';

export const CounterIsland = reactIsland(
  'Counter' satisfies keyof typeof widgetPack.islands,
  Counter,
);
