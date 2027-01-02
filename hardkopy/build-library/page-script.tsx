/* Puts the script on a page that starts its islands:

     <PageScript src={islandStarter} />

   Whatever puts an island on a page puts this there too. Hardkopy never adds it by itself,
   and the build stops if a page has an island without it. A page can have the same one more
   than once, because a browser runs a script like this only once. */
import type { IslandStarter } from '#hardkopy/browser/create-island-starter.ts';
import { browserFileOf } from '#hardkopy/internal/page/render-slot.ts';

export const PageScript = ({ src }: { src: IslandStarter<string> }) => (
  <script type="module" src={browserFileOf(src, '<PageScript>').address} />
);
