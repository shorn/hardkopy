/* A css-only site bundle: it ships a stylesheet and starts nothing, so the
   build compiles the module itself rather than a synthesized entry. */
import { bundle } from '#hardkopy/declaration/bundle.ts';
import './chrome.css';

export default bundle(import.meta, {});
