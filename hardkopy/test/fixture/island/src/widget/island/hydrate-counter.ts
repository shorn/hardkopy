import { browserFunction } from '#hardkopy/browser/browser-function.ts';
import { hydrateWithReact } from '#hardkopy/browser/react.ts';
import Counter from './Counter';

export const hydrateCounter = browserFunction(import.meta, hydrateWithReact(Counter));
