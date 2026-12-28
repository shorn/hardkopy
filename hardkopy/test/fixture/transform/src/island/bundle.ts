import { reactActivate } from '#hardkopy/browser/react.ts';
import { bundle } from '#hardkopy/declaration/bundle.ts';
import { Counter } from './Counter.tsx';

export default bundle(import.meta, { Counter: reactActivate(Counter), Plain: () => {} });
