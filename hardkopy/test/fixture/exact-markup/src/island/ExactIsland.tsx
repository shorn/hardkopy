import { reactIsland } from '#hardkopy/build-library/island.tsx';
// Type-only, so it is erased: no runtime cycle with the bundle that activates it.
import type exactBundle from './bundle.ts';
import Exact from './Exact';

export const ExactIsland = reactIsland('Exact' satisfies keyof typeof exactBundle.islands, Exact);
