/* The site bundle, carrying the stylesheet whose url() points at the mirrored
   font. */
import { bundle } from '#hardkopy/declaration/bundle.ts';
import './chrome.css';

export default bundle(import.meta, {});
