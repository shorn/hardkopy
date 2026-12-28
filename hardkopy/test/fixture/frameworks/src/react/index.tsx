/* The React article page. */
import { ReactCounterIsland } from './CounterIsland';

export const src = import.meta;

export default function Body() {
  return (
    <>
      <h1>React article</h1>
      <ReactCounterIsland start={10} />
    </>
  );
}
