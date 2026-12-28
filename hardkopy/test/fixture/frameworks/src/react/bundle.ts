/* What the /react page ships on top of the site bundle. Importing the
   reactActivate adapter is what pulls React into this bundle, and no other. */
import { bundle } from '#hardkopy/declaration/bundle.ts';
import { reactActivate } from '#hardkopy/browser/react.ts';
import Counter from './Counter';

export default bundle(import.meta, {
  ReactCounter: reactActivate(Counter),
});
