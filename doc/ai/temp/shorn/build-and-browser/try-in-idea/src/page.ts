import kopi from '#public/kopi.svg'; // 1.
import pot from '#public/pot.svg'; // 2.
import kopy from '#public/kopy.svg'; // 3. A misspelt name.
import { setUpMenu } from './menu/set-up-menu.ts';
import type { BrowserFunction } from './browser-function.ts';

export const pictures = [kopi, pot, kopy];

const island = <Props>(runInBrowser: BrowserFunction<Props>, props: NoInfer<Props>) => ({ runInBrowser, props });

export const menu = island(setUpMenu, { label: 'Menu' }); // 5.
export const wrong = island(setUpMenu, { lable: 'Menu' }); // 7. A misspelt prop.

// 7. document only exists in a browser, so this has to be underlined.
export const title = document.title;
