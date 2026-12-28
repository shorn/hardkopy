/* The Preact article page. */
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
