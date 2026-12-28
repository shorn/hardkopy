/* What the /preact page ships on top of the site bundle: preact and no React,
   through the fixture's own adapter. */
import { bundle } from '#hardkopy/declaration/bundle.ts';
import { preactActivate } from './preact-activate.ts';
import Counter from './Counter';

export default bundle(import.meta, {
  PreactCounter: preactActivate(Counter),
});
