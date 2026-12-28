/* The island's component: CounterIsland.tsx puts it on the page, and hydrate-counter.ts has
   React take it over. The markup is in the HTML either way, so only a changed count proves
   that React has. */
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
