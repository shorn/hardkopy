/* The site bundle, which every page loads. It only has the site's styles. */
import { bundle } from 'hardkopy/declaration/bundle';
import './global.css';

export default bundle(import.meta, {});
