/* What every page of this site ships: the vanilla-activated chrome island,
   so the site bundle carries no framework — the articles' bundles each bring
   their own. */
import { bundle } from '#hardkopy/declaration/bundle.ts';
import { activateChrome } from './island/activate-chrome.ts';

export default bundle(import.meta, {
  Chrome: activateChrome,
});
