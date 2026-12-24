/* What the widget page ships on top of nothing: this site declares no site
   pack, so this is the only pack in any page's lineage and the home page's
   lineage is empty.

   Importing the reactActivate adapter is what pulls React into this pack. */
import { pack } from '#hardkopy/declaration/pack.ts';
import { reactActivate } from '#hardkopy/browser/react.ts';
import Counter from './Counter';
import './counter.css';

export default pack(import.meta, {
  Counter: reactActivate(Counter),
});
