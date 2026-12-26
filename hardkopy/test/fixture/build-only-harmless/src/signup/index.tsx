import { reactIsland } from '#hardkopy/build-library/island.tsx';
import { Signup } from './Signup.tsx';

export const src = import.meta;
export const metadata = { title: 'Sign up' };
export const body = reactIsland('Signup', Signup);
export { default as pack } from './pack.ts';
