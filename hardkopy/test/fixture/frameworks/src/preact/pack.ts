/* What the /preact page ships on top of the site pack: preact and no React,
   through the fixture's own adapter. */
import { pack } from '#hardkopy/declaration/pack.ts';
import { preactActivate } from './preact-activate.ts';
import Counter from './Counter';

export default pack(import.meta, {
  PreactCounter: preactActivate(Counter),
});
