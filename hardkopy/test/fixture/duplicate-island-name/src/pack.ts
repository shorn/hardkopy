/* The site pack. Its island table is half the defect: src/article/pack.ts
   declares the same name, and both packs are in every page's lineage. */
import { pack } from '#hardkopy/declaration/pack.ts';

export default pack(import.meta, { Widget: () => {} });
