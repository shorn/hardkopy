import { browserFunction } from '#hardkopy/browser/browser-function.ts';
import { hydrateWithReact } from '#hardkopy/browser/react.ts';
import Exact from './Exact';

export const hydrateExact = browserFunction(import.meta, hydrateWithReact(Exact));
