import { bundle } from '#hardkopy/declaration/bundle.ts';
import './chrome.css';

export default bundle(import.meta, { Player: () => {} });
