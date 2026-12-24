/* A css-only site pack: it ships a stylesheet and starts nothing, so the
   bundle addresses the module itself rather than a synthesized entry. */
import { pack } from '#hardkopy/declaration/pack.ts';
import './chrome.css';

export default pack(import.meta, {});
