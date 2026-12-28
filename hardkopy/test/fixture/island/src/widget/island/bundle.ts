/* What the widget page ships on top of nothing: this site declares no site
   bundle, so this is the only one, and the home page loads none.

   Importing the reactActivate adapter is what pulls React into this bundle. */
import { bundle } from '#hardkopy/declaration/bundle.ts';
import { reactActivate } from '#hardkopy/browser/react.ts';
import Counter from './Counter';
import './counter.css';

export default bundle(import.meta, {
  Counter: reactActivate(Counter),
});
