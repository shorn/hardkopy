import type { Activate } from '#hardkopy/browser/activate.ts';
import lateUrl from './late.gif';

export const activateLate: Activate = (el) => {
  const image = new Image();
  image.src = lateUrl;
  el.append(image);
};
