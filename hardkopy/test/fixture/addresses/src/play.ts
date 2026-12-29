import { browserFunction } from '#hardkopy/browser/browser-function.ts';

export const play = browserFunction<{ path: string; files: string[]; clip: string }>(import.meta, () => {});
