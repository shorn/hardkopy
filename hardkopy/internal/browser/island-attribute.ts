/* What the element around an island says to the browser: which function to call, and when.
   internal/browser/start-islands.ts reads it.

   Props are not hand-escaped, deliberately: React escapes attribute values
   already, and U+2028/U+2029 are inert inside an attribute. A
   `<script type="application/json">` carrier would need manual escaping of
   `<`, `>`, `&` and the line separators — the reason this uses an attribute. */
import { browserFileOf, currentRender } from '#hardkopy/internal/page/render-slot.ts';
import type { BrowserValue } from '#hardkopy/internal/browser/browser-export.ts';

interface GivenIsland {
  startedBy: BrowserValue;
  on: string;
  runInBrowser: BrowserValue;
  props?: unknown;
}

/** Also notes the island, so that the finished page can be checked. */
export function islandAttributes(given: GivenIsland, usedBy: string) {
  const { startedBy, on, runInBrowser, props } = given;
  const { name, address, stylesheets } = browserFileOf(runInBrowser, usedBy);
  const starter = browserFileOf(startedBy, usedBy);
  currentRender(usedBy).islands.push({ name, starter: starter.address, given });
  return {
    className: 'island',
    'data-island': name,
    'data-on': on,
    'data-starter': starter.starterId,
    'data-script': address,
    'data-stylesheets': stylesheets.length === 0 ? undefined : stylesheets.join(' '),
    'data-props': props === undefined ? undefined : JSON.stringify(props),
  };
}
