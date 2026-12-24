/* The site pack, carrying the stylesheet whose url() dangles. */
import { pack } from '#hardkopy/declaration/pack.ts';
import './chrome.css';

export default pack(import.meta, {});
