/* What every page of this site ships: the vanilla-activated chrome island,
   so the site pack carries no framework — the articles' packs each bring
   their own. */
import { pack } from '#hardkopy/declaration/pack.ts';
import { activateChrome } from './island/activate-chrome.ts';

export default pack(import.meta, {
  Chrome: activateChrome,
});
