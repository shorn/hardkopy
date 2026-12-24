/* The site pack: css only, so every page loads a stylesheet and no script. */
import { pack } from '#hardkopy/declaration/pack.ts';
import './chrome.css';

export default pack(import.meta, {});
