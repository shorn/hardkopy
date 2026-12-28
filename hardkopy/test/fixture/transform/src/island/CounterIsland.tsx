import { reactIsland } from '#hardkopy/build-library/island.tsx';
import { Counter } from './Counter.tsx';
import type bundle from './bundle.ts';

export default reactIsland('Counter' satisfies keyof typeof bundle.islands, Counter);
