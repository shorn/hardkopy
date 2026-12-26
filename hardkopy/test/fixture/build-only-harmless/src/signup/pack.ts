import { reactActivate } from '#hardkopy/browser/react.ts';
import { pack } from '#hardkopy/declaration/pack.ts';
import { Signup } from './Signup.tsx';

export default pack(import.meta, { Signup: reactActivate(Signup) });
