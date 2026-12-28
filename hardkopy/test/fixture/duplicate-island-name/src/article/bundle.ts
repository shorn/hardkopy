/* The page's own bundle, declaring the name src/bundle.ts already declares. */
import { bundle } from '#hardkopy/declaration/bundle.ts';

export default bundle(import.meta, { Widget: () => {} });
