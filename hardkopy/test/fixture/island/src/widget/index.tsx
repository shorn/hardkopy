/* The widget page: the one page in this fixture that opts into JavaScript. */
import { CounterIsland } from './island/CounterIsland';
import counterCss from './island/counter.css';

export const src = import.meta;
export const stylesheets = [counterCss];

export default function Body() {
  return (
    <>
      <h1>Widget page</h1>
      <p>The counter below is prerendered, then hydrated.</p>
      <CounterIsland start={41} />
    </>
  );
}
