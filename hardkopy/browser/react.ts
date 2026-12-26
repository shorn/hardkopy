/* The React activation adapter — a component wrapped as an Activate.
   - importing this is what pulls React into a pack; a pack of
     vanilla-activated islands never reaches it and ships no framework
   - the container must have been emitted by build-library/island.tsx's
     reactIsland, which renders hydratable markup; hydration misaligns
     otherwise
   - Hardkopy ships this one adapter only because React is already its
     dependency — another framework's is a few lines of ordinary code in the
     consumer-project */
import { createElement, type ComponentType } from 'react';
import { hydrateRoot } from 'react-dom/client';
import type { Activate } from './activate.ts';

export function reactActivate<P>(Component: ComponentType<P>): Activate {
  return (el, props) => {
    hydrateRoot(el, createElement(Component as never, props as never), {
      // the one that the ids in the markup were made with
      identifierPrefix: el.dataset['idPrefix'] ?? '',
      onRecoverableError(error) {
        // Usually a hydration mismatch: React fell back to client rendering here.
        console.error('[islands] hydration recovered', error);
      },
    });
  };
}
