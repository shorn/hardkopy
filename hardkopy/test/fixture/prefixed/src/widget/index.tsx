/* The page with an island. The button's text changes when the island has
   activated and has loaded everything it loads later. */
import { Island } from '#hardkopy/build-library/island.tsx';
import type widgetBundle from './island/bundle.ts';

export const src = import.meta;

export default function Body() {
  return (
    <>
      <h1>prefixed widget</h1>
      <Island name={'Widget' satisfies keyof typeof widgetBundle.islands}>
        <button type="button">load</button>
      </Island>
    </>
  );
}
