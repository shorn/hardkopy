/* Vanilla activation — enough to prove the notFound page's own bundle compiles,
   ships and activates like any page's. */
import type { Activate } from '#hardkopy/browser/activate.ts';

export const activateMissing: Activate = (el) => {
  el.setAttribute('data-activated', 'true');
};
