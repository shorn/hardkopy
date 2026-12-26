/* What the /react page ships on top of the site pack. Importing the
   reactActivate adapter is what pulls React into this pack, and no other. */
import { pack } from '#hardkopy/declaration/pack.ts';
import { reactActivate } from '#hardkopy/browser/react.ts';
import Counter from './Counter';
import Field from './Field';

export default pack(import.meta, {
  ReactCounter: reactActivate(Counter),
  ReactField: reactActivate(Field),
});
