import words from '#public/words.json';
import { browserFunction } from '../browser-function.ts';

/** Runs in the browser, so document is fine here. */
export const setUpMenu = browserFunction<{ label: string }>(import.meta, (island, { label }) => {
  const button = document.createElement('button');
  button.textContent = label;
  button.addEventListener('click', () => void fetch(words));
  island.append(button);
});

// 6. process only exists in node, so this has to be underlined.
export const mistake = process.cwd();
