/* The Preact article page. No route declared: /preact derives from this dir. */
import { PreactCounterIsland } from './CounterIsland';

export const src = import.meta;

export default function Body() {
  return (
    <>
      <h1>Preact article</h1>
      <PreactCounterIsland start={20} />
    </>
  );
}
