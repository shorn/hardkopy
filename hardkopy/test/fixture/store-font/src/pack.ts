/* The site pack, carrying the stylesheet whose url() points at the mirrored
   font. */
import { pack } from '#hardkopy/declaration/pack.ts';
import './chrome.css';

export default pack(import.meta, {});
