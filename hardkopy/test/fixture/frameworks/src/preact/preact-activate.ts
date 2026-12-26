/* This fixture's own Preact adapter — the island contract is a plain function, so
   a framework Hardkopy has never heard of costs these few lines (the real
   site's lorem-ipsum-four article is the live original of this shape). */
import { h, hydrate, type ComponentType } from 'preact';
import type { Activate } from '#hardkopy/browser/activate.ts';

export function preactActivate<P>(Component: ComponentType<P>): Activate {
  return (el, props) => {
    hydrate(h(Component as never, props as never), el);
  };
}
