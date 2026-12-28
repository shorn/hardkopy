/* The notFound page's own bundle — the only one that no route loads. */
import { bundle } from '#hardkopy/declaration/bundle.ts';
import { activateMissing } from './activate-missing.ts';

export default bundle(import.meta, {
  Missing: activateMissing,
});
