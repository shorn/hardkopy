/* The React article page. No route declared: /react derives from this dir. */
import { ReactCounterIsland } from './CounterIsland';
import { ReactFieldIsland } from './FieldIsland';

export const src = import.meta;

// outside of any component, where React has no hooks
const counter = ReactCounterIsland({ start: 10 });

export default function Body() {
  return (
    <>
      <h1>React article</h1>
      {counter}
      <ReactFieldIsland label="Name" />
      <ReactFieldIsland label="Email" />
    </>
  );
}
