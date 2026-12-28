/* The widget page: the one page in this fixture that opts into JavaScript. */
import { CounterIsland } from './island/CounterIsland';

export const src = import.meta;

export default function Body() {
  return (
    <>
      <h1>Widget page</h1>
      <p>The counter below is prerendered, then activated.</p>
      <CounterIsland start={41} />
    </>
  );
}
