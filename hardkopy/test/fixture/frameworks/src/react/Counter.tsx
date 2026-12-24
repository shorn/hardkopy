/* The React article's island. The label names the framework so an assertion
   on the button text says which counter it is watching. */
import { useState } from 'react';

export default function Counter({ start = 0 }: { start?: number }) {
  const [count, setCount] = useState(start);
  return (
    <button type="button" onClick={() => setCount(count + 1)}>
      react count: {count}
    </button>
  );
}
