import { pack } from '#hardkopy/declaration/pack.ts';

export default pack(import.meta, { Menu: () => {} });
export const pagePack = pack(import.meta, { Counter: () => {} });
