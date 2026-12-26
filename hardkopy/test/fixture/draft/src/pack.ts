import { pack } from '#hardkopy/declaration/pack.ts';
import { activateLate } from './island/activate-late.ts';

export default pack(import.meta, { Late: activateLate });
