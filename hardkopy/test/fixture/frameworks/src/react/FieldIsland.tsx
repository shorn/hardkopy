import { reactIsland } from '#hardkopy/build-library/island.tsx';
import type reactPack from './pack.ts';
import Field from './Field';

export const ReactFieldIsland = reactIsland(
  'ReactField' satisfies keyof typeof reactPack.islands,
  Field,
);
