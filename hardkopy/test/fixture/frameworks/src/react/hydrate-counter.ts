/* Importing hydrateWithReact is what puts React in this script, and in no other. */
import { browserFunction } from '#hardkopy/browser/browser-function.ts';
import { hydrateWithReact } from '#hardkopy/browser/react.ts';
import Counter from './Counter';

export const hydrateReactCounter = browserFunction(import.meta, hydrateWithReact(Counter));
