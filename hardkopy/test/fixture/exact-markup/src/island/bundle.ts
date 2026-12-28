import { bundle } from '#hardkopy/declaration/bundle.ts';
import { reactActivate } from '#hardkopy/browser/react.ts';
import Exact from './Exact';

export default bundle(import.meta, {
  Exact: reactActivate(Exact),
});
