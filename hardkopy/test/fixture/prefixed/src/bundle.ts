/* The site bundle: css only, so every page loads a stylesheet and no script. */
import { bundle } from '#hardkopy/declaration/bundle.ts';
import './chrome.css';

export default bundle(import.meta, {});
