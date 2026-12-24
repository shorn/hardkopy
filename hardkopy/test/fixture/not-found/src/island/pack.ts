/* The notFound page's own pack — the one lineage slot no route serves. */
import { pack } from '#hardkopy/declaration/pack.ts';
import { activateMissing } from './activate-missing.ts';

export default pack(import.meta, {
  Missing: activateMissing,
});
