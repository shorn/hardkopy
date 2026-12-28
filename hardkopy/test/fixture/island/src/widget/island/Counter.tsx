/* The island itself: prerendered by CounterIsland.tsx, hydrated by the bundle's
   reactActivate. The count is what proves activation happened — the markup is
   in the HTML either way, so only a state change distinguishes an activated
   container from an inert one. */
import { useState } from 'react';

export default function Counter({ start = 0 }: { start?: number }) {
  const [count, setCount] = useState(start);
  return (
    <div className="counter">
      <button type="button" onClick={() => setCount(count + 1)}>
        count: {count}
      </button>
    </div>
  );
}
