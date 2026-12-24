/* The page's own pack, declaring the name src/pack.ts already declares. */
import { pack } from '#hardkopy/declaration/pack.ts';

export default pack(import.meta, { Widget: () => {} });
