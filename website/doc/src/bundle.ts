/* The site bundle, which every page loads. It declares no islands, so a page has no
   JavaScript unless it has a bundle of its own. */
import { bundle } from 'hardkopy/declaration/bundle';
import './global.css';

export default bundle(import.meta, {});
