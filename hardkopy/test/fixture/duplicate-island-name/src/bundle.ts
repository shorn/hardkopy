/* The site bundle. Its island table is half the defect: src/article/bundle.ts
   declares the same name, and the page loads both bundles. */
import { bundle } from '#hardkopy/declaration/bundle.ts';

export default bundle(import.meta, { Widget: () => {} });
