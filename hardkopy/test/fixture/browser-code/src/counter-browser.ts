import { browserFunction } from '#hardkopy/browser/browser-function.ts';
import { hydrateWithReact, replaceWithReact } from '#hardkopy/browser/react.ts';
import { Counter } from './Counter.tsx';

export const hydrateCounter = browserFunction(import.meta, hydrateWithReact(Counter));
export const replaceCounter = browserFunction(import.meta, replaceWithReact(Counter));
